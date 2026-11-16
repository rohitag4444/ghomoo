import { apiFetch } from "@/src/services/api/client";
import type {
  Property,
  PropertyCategory,
  PropertyCategorizedPhotos,
  PropertyFinance,
  PropertyLegal,
  PropertyOwnerStats,
  PropertyPolicies,
  PropertyRoom,
  PropertyType,
  PropertyVideo,
} from "@/src/types/models";

export interface CreatePropertyInput {
  name: string;
  propertyCategory?: PropertyCategory;
  propertySubtype?: string;
  propertyType: PropertyType;
  legalOwnerName: string;
  propertyManagerName?: string;
  contactEmail?: string;
  description: string;
  address: string;
  locality?: string;
  city: string;
  state: string;
  country?: string;
  postalCode?: string;
  location?: {
    latitude?: number | null;
    longitude?: number | null;
    address?: string;
    locality?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
  };
  pricePerDay: number;
  maxGuests: number;
  rooms?: PropertyRoom[];
  amenities: string[];
  images: string[];
  categorizedPhotos?: PropertyCategorizedPhotos;
  videos?: PropertyVideo[];
  contactPhone?: string;
  checkInTime: string;
  checkOutTime: string;
  policies?: PropertyPolicies;
  finance?: PropertyFinance;
  legal?: PropertyLegal;
}

export interface GeocodeAddress {
  street: string;
  locality: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  formatted?: string;
  latitude: number;
  longitude: number;
}

export interface ReverseGeocodeResponse {
  success: boolean;
  address: GeocodeAddress;
  message?: string;
}

export interface UploadMediaResponse {
  success: boolean;
  url: string;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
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

  getOwnerPropertyById(id: string, token?: string) {
    return apiFetch<PropertyDetailResponse>(`/properties/owner/property/${id}`, { token });
  },

  reverseGeocode(lat: number, lng: number) {
    return apiFetch<ReverseGeocodeResponse>(
      `/properties/geocode/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
    );
  },

  uploadMedia(file: File, token?: string) {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch<UploadMediaResponse>("/properties/upload-media", {
      method: "POST",
      body: formData,
      token,
    });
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

  adminUpdateProperty(id: string, updates: Partial<CreatePropertyInput>, token?: string) {
    return apiFetch<{ success: boolean; message: string; property: Property }>(
      `/properties/admin/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(updates),
        token,
      }
    );
  },
};

