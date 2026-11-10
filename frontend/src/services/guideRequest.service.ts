import { apiFetch } from "@/src/services/api/client";

export interface CreateGuideRequestInput {
  destination: string;
  preferredDate: string;
  duration: string;
  travellersCount: number;
  language: string;
  interests?: string[];
  budget?: number | null;
  additionalRequirements?: string;
}

export interface GuideRequestItem {
  _id: string;
  travellerId:
    | {
        _id: string;
        name: string;
        email?: string;
        profilePhotoUrl?: string;
      }
    | string;
  destination: string;
  preferredDate: string;
  duration: string;
  travellersCount: number;
  language: string;
  interests: string[];
  budget?: number | null;
  additionalRequirements?: string;
  status: "open" | "accepted" | "cancelled" | "completed";
  acceptedGuideId?: {
    _id: string;
    name: string;
    email: string;
    profilePhotoUrl?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export const guideRequestService = {
  create(payload: CreateGuideRequestInput, token?: string) {
    return apiFetch<{ success: boolean; message: string; data: GuideRequestItem }>(
      "/guide-requests",
      {
        method: "POST",
        body: JSON.stringify(payload),
        token,
      }
    );
  },

  getMyRequests(token?: string) {
    return apiFetch<{ success: boolean; data: GuideRequestItem[] }>(
      "/guide-requests/my",
      { token }
    );
  },

  cancel(id: string, token?: string) {
    return apiFetch<{ success: boolean; message: string; data: GuideRequestItem }>(
      `/guide-requests/${id}/cancel`,
      {
        method: "PATCH",
        token,
      }
    );
  },

  getOpenRequests(token?: string) {
    return apiFetch<{ success: boolean; data: GuideRequestItem[] }>(
      "/guide-requests/open",
      { token }
    );
  },

  respond(id: string, decision: "accepted" | "declined", token?: string) {
    return apiFetch<{ success: boolean; message: string; data?: GuideRequestItem }>(
      `/guide-requests/${id}/respond`,
      {
        method: "PATCH",
        body: JSON.stringify({ decision }),
        token,
      }
    );
  },
};

