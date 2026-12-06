import json
import logging
from django.conf import settings
from django.core.exceptions import RequestDataTooBig
from django.db import DatabaseError, transaction
from places.views import coordinates, list_cafes
import requests
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.utils import timezone
import re
from .models import Conversation, Message, SentimentAnalysis, UserPreference, AIRecommendation

logger = logging.getLogger(__name__)


@csrf_exempt
@require_http_methods(["POST"])
def chat_with_ai(request):
    try:
        if len(request.body) > 8192:
            return JsonResponse({"error": "Request is too large."}, status=413)
        data = json.loads(request.body)
        if not isinstance(data, dict):
            raise ValueError("Expected a JSON object.")
        message = data.get("message")
        session_id = data.get("session_id")
        if not isinstance(message, str) or not 1 <= len(message.strip()) <= 500:
            raise ValueError("Message must contain 1–500 characters.")
        if not isinstance(session_id, str) or not 1 <= len(session_id.strip()) <= 100:
            raise ValueError("Session ID must contain 1–100 characters.")
        origin = coordinates(data.get("lat"), data.get("lng"))
    except (ValueError, RequestDataTooBig) as error:
        return JsonResponse({"error": "Invalid JSON body." if isinstance(error, (json.JSONDecodeError, UnicodeError, RequestDataTooBig)) else str(error)}, status=400)

    analysis = analyze_sentiment_with_ollama(message) if settings.OLLAMA_ENABLED else fallback_sentiment_analysis(message)
    sentiment = analysis.get("sentiment", "neutral")
    preferences = analysis.get("preferences") or {}
    if not isinstance(preferences, dict):
        preferences = {}
    cafes = list_cafes(origin, budget=preferences.get("budget"), vibe=str(preferences.get("vibe") or ""))
    recommendations = [
        {
            **cafe,
            "address": cafe["vicinity"],
            "price_level": cafe["price_range"],
            "distance": round(cafe["distance"] * 1.609344, 1),
        }
        for cafe in cafes[:3]
    ]
    reply = "Here are three picks from the Sydney demo catalogue."
    if settings.OLLAMA_ENABLED:
        reply = generate_ai_response(message, sentiment, preferences, session_id)

    try:
        with transaction.atomic():
            conversation, _ = Conversation.objects.get_or_create(session_id=session_id)
            user_message = Message.objects.create(conversation=conversation, role="user", content=message)
            SentimentAnalysis.objects.create(
                message=user_message, sentiment=sentiment, confidence=analysis.get("confidence", 0.8),
                extracted_preferences=preferences,
            )
            save_user_preferences(session_id, preferences, analysis.get("confidence", 0.8))
            Message.objects.create(conversation=conversation, role="assistant", content=reply)
            AIRecommendation.objects.bulk_create([
                AIRecommendation(
                    conversation=conversation, place_id=cafe["id"], place_name=cafe["name"],
                    recommendation_reason="Matched against the Sydney demo catalogue",
                    sentiment_context=sentiment,
                )
                for cafe in recommendations
            ])
    except DatabaseError:
        logger.exception("Unable to persist café guide conversation")
        return JsonResponse({"error": "Guide temporarily unavailable."}, status=503)

    return JsonResponse({"message": reply, "recommendations": recommendations, "sentiment": sentiment, "session_id": session_id})


def analyze_sentiment_with_ollama(text):
    """Use Ollama to analyze sentiment and extract preferences"""
    try:
        # Prompt for sentiment analysis and preference extraction
        prompt = f"""
        Analyze this café search request: "{text}"
        
        Respond with ONLY a JSON object in this exact format:
        {{
            "sentiment": "one_word_mood",
            "confidence": 0.85,
            "preferences": {{
                "budget": "low/medium/high",
                "vibe": "cozy/trendy/quiet/social/study",
                "location": "nearby/anywhere/specific_area",
                "special_needs": "wifi/outdoor_seating/quiet/accessible"
            }}
        }}
        
        Sentiment options: happy, excited, calm, stressed, sad, angry, neutral, social, focused
        """
        
        # Call Ollama API
        response = requests.post('http://localhost:11434/api/generate', {
            'model': 'llama2',
            'prompt': prompt,
            'stream': False,
        })
        
        if response.status_code == 200:
            result = response.json()
            ai_response = result.get('response', '')
            
            # Try to parse JSON from response
            try:
                # Extract JSON from the response
                json_start = ai_response.find('{')
                json_end = ai_response.rfind('}') + 1
                if json_start != -1 and json_end != 0:
                    parsed_data = json.loads(ai_response[json_start:json_end])
                    return {
                        'sentiment': parsed_data.get('sentiment', 'neutral'),
                        'confidence': parsed_data.get('confidence', 0.5),
                        'preferences': parsed_data.get('preferences', {})
                    }
            except json.JSONDecodeError:
                pass
            
            # Fallback: keyword-based sentiment analysis
            return fallback_sentiment_analysis(text)
        else:
            return fallback_sentiment_analysis(text)
            
    except Exception as e:
        print(f"Ollama error: {e}")
        return fallback_sentiment_analysis(text)

def fallback_sentiment_analysis(text):
    """Fallback sentiment analysis when Ollama fails"""
    text_lower = text.lower()
    
    # Simple keyword-based sentiment analysis
    happy_words = ['happy', 'excited', 'great', 'awesome', 'love', 'enjoy']
    stressed_words = ['stressed', 'busy', 'work', 'study', 'quiet', 'peaceful']
    social_words = ['friends', 'meet', 'social', 'fun', 'party', 'group']
    focused_words = ['study', 'work', 'focus', 'quiet', 'concentration']
    
    if any(word in text_lower for word in happy_words):
        sentiment = 'happy'
    elif any(word in text_lower for word in stressed_words):
        sentiment = 'stressed'
    elif any(word in text_lower for word in social_words):
        sentiment = 'social'
    elif any(word in text_lower for word in focused_words):
        sentiment = 'focused'
    else:
        sentiment = 'neutral'
    
    # Extract basic preferences
    preferences = {
        'budget': 'medium',
        'vibe': 'neutral',
        'location': 'anywhere',
        'special_needs': 'none'
    }
    
    if any(word in text_lower for word in ['cheap', 'affordable', 'budget']):
        preferences['budget'] = 'low'
    elif any(word in text_lower for word in ['expensive', 'luxury', 'premium']):
        preferences['budget'] = 'high'
    
    if any(word in text_lower for word in ['cozy', 'quiet', 'peaceful']):
        preferences['vibe'] = 'quiet'
    elif any(word in text_lower for word in ['trendy', 'vibrant', 'lively']):
        preferences['vibe'] = 'trendy'
    
    return {
        'sentiment': sentiment,
        'confidence': 0.6,
        'preferences': preferences
    }

def generate_ai_response(user_message, sentiment, preferences, session_id):
    """Generate AI response with real café recommendations"""
    try:
        # Call Ollama for conversational response
        ollama_url = "http://localhost:11434/api/generate"
        prompt = f"""
        You are a friendly AI matcha guide. A user said: "{user_message}"
        Their mood is: {sentiment}
        Their preferences: {preferences}
        
        Respond in a friendly, helpful way and suggest what kind of café experience would be perfect for them.
        Keep it conversational and warm.
        """
        
        payload = {
            "model": "llama3.2:1b",
            "prompt": prompt,
            "stream": False
        }
        
        response = requests.post(ollama_url, json=payload, timeout=10)
        if response.status_code == 200:
            result = response.json()
            ai_message = result.get('response', '').strip()
        else:
            ai_message = generate_fallback_response(sentiment, preferences)
            
    except Exception as e:
        print(f"Ollama error: {e}")
        ai_message = generate_fallback_response(sentiment, preferences)
    
    return ai_message

def generate_fallback_response(sentiment, preferences):
    """Generate fallback response when Ollama fails"""
    mood_responses = {
        'happy': "I can see you're in a great mood! Let me find you a vibrant, exciting matcha spot that matches your energy.",
        'excited': "Your enthusiasm is contagious! I'll look for a lively, fun café that can keep up with your excitement.",
        'calm': "I understand you're looking for a peaceful experience. Let me find you a serene, calming matcha café.",
        'stressed': "I can sense you need a peaceful place right now. Let me find you a quiet, relaxing café where you can unwind.",
        'social': "Perfect! You're looking for a great place to meet friends. I'll find you a social, welcoming café with great atmosphere.",
        'focused': "I see you need a place to concentrate. Let me find you a quiet, focused environment perfect for work or study.",
        'neutral': "I'd love to help you find the perfect matcha café! Let me search for some great options that might interest you."
    }
    
    return mood_responses.get(sentiment, mood_responses['neutral'])

def save_user_preferences(session_id, preferences, confidence):
    """Save extracted user preferences to database"""
    try:
        for pref_type, pref_value in preferences.items():
            if pref_value and pref_value != 'none':
                UserPreference.objects.update_or_create(
                    session_id=session_id,
                    preference_type=pref_type,
                    defaults={
                        'preference_value': pref_value,
                        'confidence': confidence,
                        'extracted_at': timezone.now()
                    }
                )
    except Exception as e:
        print(f"Error saving preferences: {e}")

def generate_placeholder_image(request, width, height):
    """Generate a simple placeholder image with specified dimensions"""
    if not (1 <= width <= 1024 and 1 <= height <= 1024):
        return JsonResponse({"error": "Dimensions must be between 1 and 1024."}, status=400)
    try:
        from PIL import Image, ImageDraw, ImageFont
        import io
        
        # Create a new image with the specified dimensions
        img = Image.new('RGB', (int(width), int(height)), color='#f0f0f0')
        draw = ImageDraw.Draw(img)
        
        # Try to use a default font, fallback to basic if not available
        try:
            # Try multiple font paths for different systems
            font_paths = [
                "/System/Library/Fonts/Arial.ttf",  # macOS
                "/System/Library/Fonts/Helvetica.ttc",  # macOS alternative
                "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",  # Linux
                "C:/Windows/Fonts/arial.ttf",  # Windows
            ]
            
            font = None
            for font_path in font_paths:
                try:
                    font = ImageFont.truetype(font_path, min(20, int(min(width, height) / 10)))
                    break
                except:
                    continue
            
            if font is None:
                font = ImageFont.load_default()
                
        except Exception as e:
            print(f"Font loading error: {e}")
            font = ImageFont.load_default()
        
        # Add text to the image
        text = f"{width}x{height}"
        text_bbox = draw.textbbox((0, 0), text, font=font)
        text_width = text_bbox[2] - text_bbox[0]
        text_height = text_bbox[3] - text_bbox[1]
        
        # Center the text
        x = (int(width) - text_width) // 2
        y = (int(height) - text_height) // 2
        
        # Draw text with a dark color
        draw.text((x, y), text, fill='#666666', font=font)
        
        # Convert to bytes
        img_io = io.BytesIO()
        img.save(img_io, 'PNG')
        img_io.seek(0)
        
        from django.http import HttpResponse
        response = HttpResponse(img_io.getvalue(), content_type='image/png')
        response['Cache-Control'] = 'public, max-age=31536000'  # Cache for 1 year
        return response
        
    except Exception as e:
        print(f"Error generating placeholder image: {e}")
        # Return a simple 1x1 pixel image as fallback
        from django.http import HttpResponse
        response = HttpResponse(
            b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc```\x00\x00\x00\x04\x00\x01\xf6\x178U\x00\x00\x00\x00IEND\xaeB`\x82',
            content_type='image/png'
        )
        return response
