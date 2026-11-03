import { apiFetch, type ApiEnvelope } from "@/src/services/api/client";
import type { User } from "@/src/types/models";

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: "traveller" | "guide";
}

export interface LoginRequest {
  email: string;
  password: string;
  role: "traveller" | "guide";
}

export interface AuthSession {
  user: User;
  accessToken?: string;
  expiresAt?: string;
}

export const authService = {
  register(payload: RegisterRequest) {
    return apiFetch<ApiEnvelope<AuthSession>>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  login(payload: LoginRequest) {
    return apiFetch<ApiEnvelope<AuthSession>>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  logout(token?: string) {
    return apiFetch<ApiEnvelope<null>>("/auth/logout", {
      method: "POST",
      token,
    });
  },

  currentUser(token: string) {
    return apiFetch<ApiEnvelope<User>>("/users/me", { token });
  },
};
