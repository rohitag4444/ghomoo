import { apiFetch } from "@/src/services/api/client";
import type { DestinationCategory, Pagination } from "@/src/types/models";

export interface DestinationApiRecord {
  _id: string;
  name: string;
  slug: string;
  locationId: string | Record<string, unknown>;
  shortDescription: string;
  description: string;
  images: string[];
  category: DestinationCategory;
  tags: string[];
  bestTimeToVisit: string[];
  estimatedVisitDurationMinutes: number;
  priceLevel: "free" | "budget" | "moderate" | "premium";
  isFeatured: boolean;
  isActive: boolean;
}

export interface DestinationListParams {
  page?: number;
  limit?: number;
  locationId?: string;
  category?: DestinationCategory;
  featured?: boolean;
  search?: string;
}

export interface DestinationListResponse {
  success: boolean;
  destinations: DestinationApiRecord[];
  pagination: Pagination;
}

export interface DestinationDetailResponse {
  success: boolean;
  destination: DestinationApiRecord;
}

export async function getDestinations(
  params: DestinationListParams = {},
): Promise<DestinationListResponse> {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  return apiFetch<DestinationListResponse>(
    `/destinations${query ? `?${query}` : ""}`,
  );
}

export function getDestination(id: string): Promise<DestinationDetailResponse> {
  return apiFetch<DestinationDetailResponse>(`/destinations/${id}`);
}
