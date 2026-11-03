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
  bio: string;
  languages: string[];
}

export interface GuideApplicationRecord {
  _id: string;
  userId: string | Record<string, unknown>;
  bio: string;
  languages: string[];
  verificationStatus: "pending" | "approved" | "rejected";
  verificationNote?: string;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GuideApplicationResponse {
  success: boolean;
  message?: string;
  application: GuideApplicationRecord;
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

  apply(payload: GuideApplicationRequest, token: string) {
    return apiFetch<GuideApplicationResponse>("/guides/apply", {
      method: "POST",
      body: JSON.stringify(payload),
      token,
    });
  },

  currentApplication(token: string) {
    return apiFetch<GuideApplicationResponse>("/guides/me", { token });
  },
};
