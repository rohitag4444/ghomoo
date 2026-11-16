import { apiFetch, type ApiEnvelope } from "@/src/services/api/client";
import type { Pagination } from "@/src/types/models";

export interface CreateBookingRequest {
  guideId: string;
  locationId: string;
  startTime: string;
  endTime: string;
  rateType: "hourly" | "daily";
  participants: number;
  specialRequests?: string;
}

export interface BookingRecord {
  _id: string;
  bookingReference?: string;
  travellerId: string;
  guideId: string;
  locationId: string;
  startTime: string;
  endTime: string;
  participants: number;
  unitPrice: number;
  totalPrice: number;
  currencyCode: string;
  rateType: "hourly" | "daily";
  status: "pending" | "confirmed" | "declined" | "cancelled" | "completed" | "expired";
  expiresAt: string;
  specialRequests: string;
}

export interface BookingListResponse {
  success: boolean;
  data: BookingRecord[];
  pagination: Pagination;
}

export const bookingService = {
  create(payload: CreateBookingRequest, token?: string) {
    return apiFetch<ApiEnvelope<BookingRecord>>("/bookings", {
      method: "POST",
      body: JSON.stringify(payload),
      token,
    });
  },

  mine(token?: string, page = 1, limit = 20) {
    return apiFetch<BookingListResponse>(
      `/bookings/my?page=${page}&limit=${limit}`,
      { token },
    );
  },

  guideRequests(token?: string, page = 1, limit = 20, status?: BookingRecord["status"]) {
    const statusQuery = status ? `&status=${encodeURIComponent(status)}` : "";
    return apiFetch<BookingListResponse>(
      `/bookings/guide?page=${page}&limit=${limit}${statusQuery}`,
      { token },
    );
  },

  detail(id: string, token?: string) {
    return apiFetch<ApiEnvelope<BookingRecord>>(`/bookings/${id}`, { token });
  },

  cancel(id: string, token?: string, reason?: string) {
    return apiFetch<ApiEnvelope<BookingRecord>>(`/bookings/${id}/cancel`, {
      method: "PATCH",
      body: JSON.stringify(reason ? { reason } : {}),
      token,
    });
  },

  respond(id: string, decision: "accepted" | "declined", token?: string) {
    return apiFetch<ApiEnvelope<BookingRecord>>(`/bookings/${id}/respond`, {
      method: "PATCH",
      body: JSON.stringify({ decision }),
      token,
    });
  },

  complete(id: string, token?: string) {
    return apiFetch<ApiEnvelope<BookingRecord>>(`/bookings/${id}/complete`, {
      method: "PATCH",
      token,
    });
  },
};
