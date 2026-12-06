import { useState, useCallback } from 'react';
import { Review, ReviewsData, mockReviews } from '@/data/reviews';

const STORAGE_KEY = 'mm_reviews';

function readReviews(): ReviewsData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return mockReviews;
    const parsed: ReviewsData = JSON.parse(stored);
    return Object.fromEntries(Object.entries(parsed).map(([placeId, entries]) => [
      placeId, entries.map((review) => ({ ...review, date: new Date(review.date) })),
    ]));
  } catch {
    return mockReviews;
  }
}

export const useReviews = () => {
  const [reviews, setReviews] = useState(readReviews);

  const addReview = useCallback((placeId: string, review: Omit<Review, 'id' | 'date' | 'placeId'>) => {
    const current = readReviews();
    const newReview = { ...review, placeId, id: crypto.randomUUID(), date: new Date() };
    const next = { ...current, [placeId]: [...(current[placeId] || []), newReview] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setReviews(next);
  }, []);

  // Get reviews for a specific place
  const getReviewsForPlace = useCallback((placeId: string) => {
    return reviews[placeId] || [];
  }, [reviews]);

  // Get all reviews across all places
  const getAllReviews = useCallback(() => {
    return Object.values(reviews).flat();
  }, [reviews]);

  // Get total number of reviews
  const getTotalReviews = useCallback(() => {
    return Object.values(reviews).reduce((total, placeReviews) => total + placeReviews.length, 0);
  }, [reviews]);

  // Get average rating for a place
  const getAverageRating = useCallback((placeId: string) => {
    const placeReviews = reviews[placeId] || [];
    if (placeReviews.length === 0) return 0;
    
    const totalRating = placeReviews.reduce((sum, review) => sum + review.rating, 0);
    return Math.round((totalRating / placeReviews.length) * 10) / 10; // Round to 1 decimal place
  }, [reviews]);

  // Get reviews sorted by date (newest first)
  const getReviewsSortedByDate = useCallback((placeId: string) => {
    const placeReviews = reviews[placeId] || [];
    return [...placeReviews].sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [reviews]);

  return {
    reviews,
    addReview,
    getReviewsForPlace,
    getAllReviews,
    getTotalReviews,
    getAverageRating,
    getReviewsSortedByDate
  };
};
