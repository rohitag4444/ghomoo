import { apiFetch } from "@/src/services/api/client";
import type { PropertyBooking } from "@/src/types/models";

export interface CreatePropertyBookingInput {
  propertyId: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  guests: number;
  specialRequests?: string;
}

export interface PropertyBookingsResponse {
  success: boolean;
  bookings: PropertyBooking[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const propertyBookingService = {
  createBooking(data: CreatePropertyBookingInput, token?: string) {
    return apiFetch<{ success: boolean; message: string; booking: PropertyBooking }>(
      "/property-bookings",
      {
        method: "POST",
        body: JSON.stringify(data),
        token,
      }
    );
  },

  getMyBookings(params: { page?: number; limit?: number } = {}, token?: string) {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));
    const qs = query.toString();
    return apiFetch<PropertyBookingsResponse>(
      `/property-bookings/my${qs ? `?${qs}` : ""}`,
      { token }
    );
  },

  getBookingById(id: string, token?: string) {
    return apiFetch<{ success: boolean; booking: PropertyBooking }>(
      `/property-bookings/my/${id}`,
      { token }
    );
  },

  cancelBooking(id: string, reason?: string, token?: string) {
    return apiFetch<{ success: boolean; message: string; booking: PropertyBooking }>(
      `/property-bookings/my/${id}/cancel`,
      {
        method: "PATCH",
        body: JSON.stringify({ reason }),
        token,
      }
    );
  },

  getOwnerBookings(params: { page?: number; limit?: number } = {}, token?: string) {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));
    const qs = query.toString();
    return apiFetch<PropertyBookingsResponse>(
      `/property-bookings/owner${qs ? `?${qs}` : ""}`,
      { token }
    );
  },

  respondToBooking(id: string, decision: "confirmed" | "rejected", token?: string) {
    return apiFetch<{ success: boolean; message: string; booking: PropertyBooking }>(
      `/property-bookings/owner/${id}/respond`,
      {
        method: "PATCH",
        body: JSON.stringify({ decision }),
        token,
      }
    );
  },
};
