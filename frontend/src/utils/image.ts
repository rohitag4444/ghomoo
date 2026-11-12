export const DEFAULT_HOTEL_COVER =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80";

export const ALLOWED_HOTEL_IMAGE_HOSTS = new Set([
  "images.unsplash.com",
  "m.ahstatic.com",
]);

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

