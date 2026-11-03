import { apiFetch, type ApiEnvelope } from "@/src/services/api/client";
import type { Pagination, Review } from "@/src/types/models";

export interface ReviewListResponse {
  reviews: Review[];
  summary?: {
    averageRating: number;
    totalReviews: number;
  };
  pagination: Pagination;
}

export interface SubmitReviewRequest {
  bookingId: string;
  rating: number;
  title?: string;
  comment: string;
  images?: string[];
}

export const reviewService = {
  forGuide(guideId: string, page = 1, limit = 20) {
    return apiFetch<ApiEnvelope<ReviewListResponse>>(
      `/reviews/guide/${guideId}?page=${page}&limit=${limit}`,
    );
  },

  mine(token: string, page = 1, limit = 20) {
    return apiFetch<ApiEnvelope<ReviewListResponse>>(
      `/reviews/my?page=${page}&limit=${limit}`,
      { token },
    );
  },

  submit(payload: SubmitReviewRequest, token: string) {
    return apiFetch<ApiEnvelope<Review>>("/reviews", {
      method: "POST",
      body: JSON.stringify(payload),
      token,
    });
  },
};
