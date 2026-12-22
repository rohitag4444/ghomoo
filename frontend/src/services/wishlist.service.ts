
import { apiFetch, type ApiEnvelope } from "@/src/services/api/client";
import { DEMO_STORAGE_KEYS, readDemoStorage, writeDemoStorage } from "@/src/services/demoStorage.service";
import type { WishlistState } from "@/src/types/models";

export interface WishlistRecord {
  id: string;
  itemType: "destination" | "experience";
  itemId: string;
  createdAt: string;
}

let cachedWishlist: WishlistState | null = null;

export const demoWishlistService = {
  get(): WishlistState {
    if (!cachedWishlist) {
      const stored = readDemoStorage<WishlistState | null>(DEMO_STORAGE_KEYS.wishlist, null);
      if (stored) {
        cachedWishlist = stored;
      } else {
        // Preserve saves created by the destination milestone before the shared wishlist service existed.
        const legacyDestinationIds = readDemoStorage<string[]>("ghoomo-saved-destinations", []);
        cachedWishlist = { destinationIds: legacyDestinationIds, experienceIds: [] };
      }
    }
    return cachedWishlist;
  },

  has(itemType: WishlistRecord["itemType"], itemId: string) {
    const wishlist = this.get();
    return itemType === "destination"
      ? wishlist.destinationIds.includes(itemId)
      : wishlist.experienceIds.includes(itemId);
  },

  toggle(itemType: WishlistRecord["itemType"], itemId: string) {
    const wishlist = this.get();
    const key = itemType === "destination" ? "destinationIds" : "experienceIds";
    const current = wishlist[key];
    const next = current.includes(itemId)
      ? current.filter((id) => id !== itemId)
      : [...current, itemId];
    const updated = { ...wishlist, [key]: next };
    cachedWishlist = updated;
    writeDemoStorage(DEMO_STORAGE_KEYS.wishlist, updated);
    return updated;
  },

  remove(itemType: WishlistRecord["itemType"], itemId: string) {
    const wishlist = this.get();
    const key = itemType === "destination" ? "destinationIds" : "experienceIds";
    const updated = { ...wishlist, [key]: wishlist[key].filter((id) => id !== itemId) };
    cachedWishlist = updated;
    writeDemoStorage(DEMO_STORAGE_KEYS.wishlist, updated);
    return updated;
  },
};

export const wishlistService = {
  list(token: string) {
    return apiFetch<ApiEnvelope<WishlistRecord[]>>("/wishlist", { token });
  },

  add(itemType: WishlistRecord["itemType"], itemId: string, token: string) {
    return apiFetch<ApiEnvelope<WishlistRecord>>("/wishlist", {
      method: "POST",
      body: JSON.stringify({ itemType, itemId }),
      token,
    });
  },

  remove(itemType: WishlistRecord["itemType"], itemId: string, token: string) {
    return apiFetch<ApiEnvelope<null>>(
      `/wishlist/${itemType}/${encodeURIComponent(itemId)}`,
      { method: "DELETE", token },
    );
  },
};
