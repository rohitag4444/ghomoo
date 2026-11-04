import { apiFetch } from "@/src/services/api/client";
import type { DestinationCategory, Pagination } from "@/src/types/models";

export interface ExperienceApiRecord {
  _id: string;
  title: string;
  slug: string;
  locationId: string | Record<string, unknown>;
  destinationId?: string | Record<string, unknown> | null;
  shortDescription: string;
  description: string;
  category: DestinationCategory | "culture" | "workshop" | "guided-tour" | "nightlife";
  images: string[];
  price: number;
  currencyCode: string;
  durationMinutes: number;
  maxParticipants: number;
  minParticipants: number;
  languages: string[];
  includedItems: string[];
  meetingPoint: string;
  cancellationPolicy: string;
  isFeatured: boolean;
  isActive: boolean;
}

export interface ExperienceListParams {
  page?: number;
  limit?: number;
  locationId?: string;
  destinationId?: string;
  category?: string;
  featured?: boolean;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
}

export interface ExperienceListResponse {
  success: boolean;
  data: ExperienceApiRecord[];
  pagination: Pagination;
}

export interface ExperienceDetailResponse {
  success: boolean;
  data: ExperienceApiRecord;
}

const queryString = (params: object) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") searchParams.set(key, String(value));
  });

  return searchParams.toString();
};

export function getExperiences(
  params: ExperienceListParams = {},
): Promise<ExperienceListResponse> {
  const query = queryString(params);
  return apiFetch<ExperienceListResponse>(`/experiences${query ? `?${query}` : ""}`);
}

export function getExperience(id: string): Promise<ExperienceDetailResponse> {
  return apiFetch<ExperienceDetailResponse>(`/experiences/${id}`);
}

export function getMyExperiences(token?: string): Promise<ExperienceListResponse> {
  return apiFetch<ExperienceListResponse>("/experiences/guide/my", { token });
}

export function createExperience(
  payload: Partial<ExperienceApiRecord>,
  token?: string,
): Promise<ExperienceDetailResponse> {
  return apiFetch<ExperienceDetailResponse>("/experiences", {
    method: "POST",
    body: JSON.stringify(payload),
    token,
  });
}

export function updateExperience(
  id: string,
  payload: Partial<ExperienceApiRecord>,
  token?: string,
): Promise<ExperienceDetailResponse> {
  return apiFetch<ExperienceDetailResponse>(`/experiences/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
    token,
  });
}

export function deleteExperience(
  id: string,
  token?: string,
): Promise<{ success: boolean; message: string }> {
  return apiFetch<{ success: boolean; message: string }>(`/experiences/${id}`, {
    method: "DELETE",
    token,
  });
}
