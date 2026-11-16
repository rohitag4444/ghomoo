export const DEFAULT_HOTEL_COVER =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80";

export const ALLOWED_HOTEL_IMAGE_HOSTS = new Set([
  "images.unsplash.com",
  "m.ahstatic.com",
]);

/**
 * Resolves any relative media URL (/uploads/...) or local object/blob URL to an accessible URL.
 * If raw is empty or invalid, returns the fallback placeholder.
 */
export function resolveMediaUrl(
  raw: unknown,
  fallback: string = DEFAULT_HOTEL_COVER
): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  // Local object URLs or data URIs generated for immediate previews
  if (trimmed.startsWith("blob:") || trimmed.startsWith("data:")) {
    return trimmed;
  }

  // Fully qualified URLs
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  // Relative uploaded media (e.g. /uploads/properties/xyz.jpg)
  const backendOrigin = (
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api"
  ).replace(/\/api\/?$/, "");

  if (trimmed.startsWith("/")) {
    return `${backendOrigin}${trimmed}`;
  }
  return `${backendOrigin}/${trimmed}`;
}

/**
 * Validates an image URL against allowed remote hosts and protocols.
 * Returns the sanitized URL or the fallback placeholder.
 */
export function getSafeHotelImageUrl(
  raw: unknown,
  fallback: string = DEFAULT_HOTEL_COVER
): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("blob:") || trimmed.startsWith("data:")) return trimmed;
  if (trimmed.startsWith("/uploads/")) return resolveMediaUrl(trimmed, fallback);
  if (trimmed.startsWith("/")) return trimmed;

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return fallback;
    }
    if (!ALLOWED_HOTEL_IMAGE_HOSTS.has(url.hostname)) {
      return fallback;
    }
    return url.href;
  } catch {
    return fallback;
  }
}

