"use client";

import { useSyncExternalStore } from "react";
import { demoWishlistService } from "@/src/services/wishlist.service";
import { useDemoToast } from "@/src/context/DemoToastContext";

export const SAVED_DESTINATIONS_KEY = "ghoomo-demo-wishlist";
export const SAVED_DESTINATIONS_CHANGE_EVENT = "ghoomo-demo-data-change";

interface SaveDestinationButtonProps {
  destinationId: string;
  destinationName: string;
  className?: string;
}

function subscribe(callback: () => void) {
  window.addEventListener(SAVED_DESTINATIONS_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SAVED_DESTINATIONS_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export default function SaveDestinationButton({
  destinationId,
  destinationName,
  className = "",
}: SaveDestinationButtonProps) {
  const saved = useSyncExternalStore(
    subscribe,
    () => demoWishlistService.has("destination", destinationId),
    () => false,
  );
  const { showToast } = useDemoToast();

  function toggleSaved(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    demoWishlistService.toggle("destination", destinationId);
    showToast(saved ? `${destinationName} removed from your wishlist.` : `${destinationName} saved to your wishlist.`);
  }

  return (
    <button
      type="button"
      className={`save-button ${saved ? "save-button-saved" : ""} ${className}`}
      aria-label={saved ? `Remove ${destinationName} from saved places` : `Save ${destinationName}`}
      aria-pressed={saved}
      onClick={toggleSaved}
    >
      {saved ? "♥" : "♡"}
    </button>
  );
}
