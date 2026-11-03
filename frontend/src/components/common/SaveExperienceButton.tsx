"use client";

import { useSyncExternalStore } from "react";
import { demoWishlistService } from "@/src/services/wishlist.service";
import { useDemoToast } from "@/src/context/DemoToastContext";

interface SaveExperienceButtonProps {
  experienceId: string;
  experienceName: string;
  className?: string;
}

function subscribe(callback: () => void) {
  window.addEventListener("ghoomo-demo-data-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("ghoomo-demo-data-change", callback);
    window.removeEventListener("storage", callback);
  };
}

export default function SaveExperienceButton({
  experienceId,
  experienceName,
  className = "",
}: SaveExperienceButtonProps) {
  const saved = useSyncExternalStore(
    subscribe,
    () => demoWishlistService.has("experience", experienceId),
    () => false,
  );
  const { showToast } = useDemoToast();

  return (
    <button
      type="button"
      className={`save-button ${saved ? "save-button-saved" : ""} ${className}`}
      aria-label={saved ? `Remove ${experienceName} from saved experiences` : `Save ${experienceName}`}
      aria-pressed={saved}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        demoWishlistService.toggle("experience", experienceId);
        showToast(saved ? `${experienceName} removed from your wishlist.` : `${experienceName} saved to your wishlist.`);
      }}
    >
      {saved ? "♥" : "♡"}
    </button>
  );
}
