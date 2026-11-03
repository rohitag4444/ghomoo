export const DEMO_STORAGE_KEYS = {
  wishlist: "ghoomo-demo-wishlist",
  bookings: "ghoomo-demo-bookings",
  session: "ghoomo-demo-session",
  guideApplication: "ghoomo-demo-guide-application",
  profile: "ghoomo-demo-profile",
  guideExperiences: "ghoomo-demo-guide-experiences",
} as const;

export function readDemoStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;

  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeDemoStorage<T>(key: string, value: T) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("ghoomo-demo-data-change"));
  } catch {
    // Demo persistence is optional. UI continues to work if storage is blocked.
  }
}

export function removeDemoStorage(key: string) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(key);
    window.dispatchEvent(new Event("ghoomo-demo-data-change"));
  } catch {
    // Demo persistence is optional.
  }
}
