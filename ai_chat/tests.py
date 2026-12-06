from unittest.mock import patch

from django.test import TestCase, override_settings
from django.urls import reverse

from .models import AIRecommendation, Conversation, Message


@override_settings(OLLAMA_ENABLED=False)
class GuideTests(TestCase):
    def test_demo_reply_persists_complete_turn_without_network(self):
        payload = {"message": "Somewhere quiet to study", "session_id": "demo-test"}
        with patch("ai_chat.views.requests.post", side_effect=AssertionError("Unexpected network request")):
            response = self.client.post(reverse("ai_chat:chat_with_ai"), payload, content_type="application/json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["recommendations"]), 3)
        self.assertEqual(Conversation.objects.count(), 1)
        self.assertEqual(Message.objects.count(), 2)
        self.assertEqual(AIRecommendation.objects.count(), 3)

    def test_invalid_body_does_not_create_conversation(self):
        for body in ("[1]", "{", '{"message": 1, "session_id": "bad"}'):
            with self.subTest(body=body):
                response = self.client.post(reverse("ai_chat:chat_with_ai"), body, content_type="application/json")
                self.assertEqual(response.status_code, 400)
        self.assertFalse(Conversation.objects.exists())
