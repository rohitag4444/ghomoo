import { apiFetch, type ApiEnvelope } from "@/src/services/api/client";
import type { GuidePreview, Pagination } from "@/src/types/models";

export interface GuideListParams {
  page?: number;
  limit?: number;
  city?: string;
  language?: string;
  expertise?: string;
  search?: string;
}

export interface GuideListResponse {
  success: boolean;
  data: GuidePreview[];
  pagination: Pagination;
}

export interface GuideApplicationRequest {
  fullName?: string;
  phone?: string;
  location?: string;
  city?: string;
  state?: string;
  languages: string[];
  expertise?: string[];
  specializations?: string[];
  experienceYears?: number;
  bio: string;
  supportingInformation?: string;
}

export interface GuideApplicationRecord {
  _id: string;
  userId: string | { _id: string; name?: string; email?: string };
  bio: string;
  phone?: string;
  location?: string;
  city?: string;
  state?: string;
  languages: string[];
  specializations?: string[];
  experienceYears?: number;
  hourlyRate?: number;
  dailyRate?: number;
  verificationStatus: "pending" | "approved" | "rejected";
  verificationNote?: string;
  supportingInformation?: string;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GuideApplicationResponse {
  success: boolean;
  message?: string;
  application: GuideApplicationRecord;
  verificationStatus?: "pending" | "approved" | "rejected";
}

export interface GuideStats {
  experienceCount: number;
  pendingBookingsCount: number;
  confirmedBookingsCount: number;
  completedBookingsCount: number;
  monthlyEarnings: number;
  rating: number;
  reviewCount: number;
  isAvailable: boolean;
  verificationStatus: "pending" | "approved" | "rejected";
}

export interface GuideStatsResponse {
  success: boolean;
  stats: GuideStats;
}

export interface GuideAvailabilityResponse {
  success: boolean;
  message: string;
  isAvailable: boolean;
}

export const guideService = {
  list(params: GuideListParams = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, String(value));
    });
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return apiFetch<GuideListResponse>(`/guides${suffix}`);
  },

  detail(id: string) {
    return apiFetch<ApiEnvelope<GuidePreview>>(`/guides/${id}`);
  },

  apply(payload: GuideApplicationRequest, token?: string) {
    return apiFetch<GuideApplicationResponse>("/guides/apply", {
      method: "POST",
      body: JSON.stringify(payload),
      token,
    });
  },

  currentApplication(token?: string) {
    return apiFetch<GuideApplicationResponse>("/guides/me", { token });
  },

  updateProfile(payload: Partial<GuideApplicationRequest> & { hourlyRate?: number; dailyRate?: number; isAvailable?: boolean }, token?: string) {
    return apiFetch<GuideApplicationResponse>("/guides/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
      token,
    });
  },

  updateAvailability(isAvailable: boolean, token?: string) {
    return apiFetch<GuideAvailabilityResponse>("/guides/me/availability", {
      method: "PATCH",
      body: JSON.stringify({ isAvailable }),
      token,
    });
  },

  getStats(token?: string) {
    return apiFetch<GuideStatsResponse>("/guides/me/stats", { token });
  },
};
