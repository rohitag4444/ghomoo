import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import HotelExplorer from "@/src/features/hotels/HotelExplorer";

export const metadata: Metadata = {
  title: "Hotels & Stays | Ghoomo",
  description: "Discover verified boutique hotels, heritage villas, and tranquil homestays across India.",
};

export default function HotelsPage() {
  return (
    <PlatformShell
      eyebrow="Handpicked stays across India"
      title="Places with character and comfort."
      description="From mountain retreats and heritage villas to boutique seaside homestays, discover stays vetted for your journey."
    >
      <HotelExplorer />
    </PlatformShell>
  );
}

