import { apiFetch } from "@/src/services/api/client";
import type { Property, PropertyOwnerStats, PropertyType } from "@/src/types/models";

export interface CreatePropertyInput {
  name: string;
  propertyType: PropertyType;
  description: string;
  address: string;
  city: string;
  state: string;
  country?: string;
  postalCode?: string;
  pricePerDay: number;
  maxGuests: number;
  amenities: string[];
  images: string[];
  contactPhone?: string;
  checkInTime: string;
  checkOutTime: string;
}

export interface SearchPropertiesParams {
  city?: string;
  propertyType?: string;
  maxPrice?: number;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PropertiesListResponse {
  success: boolean;
  count: number;
  properties: Property[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PropertyDetailResponse {
  success: boolean;
  property: Property;
}

export interface OwnerStatsResponse {
  success: boolean;
  stats: PropertyOwnerStats;
}

export const propertyService = {
  searchProperties(params: SearchPropertiesParams = {}) {
    const query = new URLSearchParams();
    if (params.city) query.set("city", params.city);
    if (params.propertyType && params.propertyType !== "all") {
      query.set("propertyType", params.propertyType);
    }
    if (params.maxPrice !== undefined && params.maxPrice > 0) {
      query.set("maxPrice", String(params.maxPrice));
    }
    if (params.search) query.set("search", params.search);
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));

    const qs = query.toString();
    return apiFetch<PropertiesListResponse>(`/properties${qs ? `?${qs}` : ""}`);
  },

  getPropertyById(id: string) {
    return apiFetch<PropertyDetailResponse>(`/properties/${id}`);
  },

  getMyProperties(token?: string) {
    return apiFetch<PropertiesListResponse>("/properties/owner/me", { token });
  },

  getOwnerStats(token?: string) {
    return apiFetch<OwnerStatsResponse>("/properties/owner/stats", { token });
  },

  createProperty(data: CreatePropertyInput, token?: string) {
    return apiFetch<{ success: boolean; message: string; property: Property }>(
      "/properties",
      {
        method: "POST",
        body: JSON.stringify(data),
        token,
      }
    );
  },

  updateProperty(id: string, data: Partial<CreatePropertyInput>, token?: string) {
    return apiFetch<{ success: boolean; message: string; property: Property }>(
      `/properties/owner/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
        token,
      }
    );
  },

  upgradeToOwner(token?: string) {
    return apiFetch<{ success: boolean; message: string; data: unknown }>(
      "/users/upgrade-owner",
      {
        method: "POST",
        token,
      }
    );
  },

  getAdminProperties(status?: "all" | "pending" | "approved" | "rejected", token?: string) {
    const query = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
    return apiFetch<PropertiesListResponse>(`/properties/admin/properties${query}`, { token });
  },

  getAdminPending(token?: string) {
    return apiFetch<PropertiesListResponse>("/properties/admin/pending", { token });
  },

  reviewProperty(id: string, decision: "approved" | "rejected", note?: string, token?: string) {
    return apiFetch<{ success: boolean; message: string; property: Property }>(
      `/properties/${id}/review`,
      {
        method: "PATCH",
        body: JSON.stringify({ decision, note }),
        token,
      }
    );
  },
};

