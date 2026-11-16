import { getCurrentIdToken } from "@/src/services/firebase.client";

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface ApiRequestOptions extends RequestInit {
  token?: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly details: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function isAuthError(error: unknown): error is ApiError {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

const apiBaseUrl = () =>
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api").replace(
    /\/$/,
    "",
  );

export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { token, ...requestInit } = options;
  const headers = new Headers(requestInit.headers);

  if (
    requestInit.body &&
    !(typeof FormData !== "undefined" && requestInit.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const explicitToken =
    typeof token === "string" && token.trim().length > 0 ? token.trim() : null;
  const authToken = explicitToken ?? (await getCurrentIdToken());

  if (authToken) {
    headers.set("Authorization", `Bearer ${authToken}`);
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      ...requestInit,
      headers,
      cache: requestInit.cache ?? "no-store",
    });
  } catch (netErr: unknown) {
    const isNetworkError =
      netErr instanceof TypeError ||
      (netErr instanceof Error &&
        (netErr.message.includes("Failed to fetch") ||
          netErr.message.includes("NetworkError") ||
          netErr.message.includes("fetch failed") ||
          netErr.message.includes("ECONNREFUSED")));

    if (isNetworkError) {
      throw new ApiError(
        "Unable to connect to Ghoomo server. Please check your network connection or verify the backend is running.",
        0,
        netErr,
      );
    }
    throw netErr;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof payload === "object" && payload !== null && "message" in payload
        ? String(payload.message)
        : "The request could not be completed.";

    throw new ApiError(message, response.status, payload);
  }

  return payload as T;
}
