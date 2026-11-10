import { apiFetch } from "@/src/services/api/client";

export interface AdminPendingGuideApplication {
  _id: string;
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  bio: string;
  phone?: string;
  location?: string;
  city?: string;
  state?: string;
  languages: string[];
  specializations?: string[];
  experienceYears?: number;
  supportingInformation?: string;
  verificationStatus: "pending" | "approved" | "rejected";
  verificationNote?: string;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PendingApplicationsResponse {
  success: boolean;
  count: number;
  applications: AdminPendingGuideApplication[];
}

export interface ReviewApplicationRequest {
  decision: "approved" | "rejected";
  note?: string;
}

export interface ReviewApplicationResponse {
  success: boolean;
  message: string;
  application: AdminPendingGuideApplication;
}

export const adminService = {
  getApplications(status?: "all" | "pending" | "approved" | "rejected", token?: string) {
    const query = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
    return apiFetch<PendingApplicationsResponse>(
      `/guides/applications${query}`,
      { token }
    );
  },

  getPendingApplications(token?: string) {
    return apiFetch<PendingApplicationsResponse>(
      "/guides/applications/pending",
      { token }
    );
  },

  reviewApplication(
    applicationId: string,
    payload: ReviewApplicationRequest,
    token?: string
  ) {
    return apiFetch<ReviewApplicationResponse>(
      `/guides/applications/${applicationId}/review`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
        token,
      }
    );
  },
};

