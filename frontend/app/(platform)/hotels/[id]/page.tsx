import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import HotelDetailsView from "@/src/features/hotels/HotelDetailsView";

interface HotelDetailsPageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "Stay Details | Ghoomo",
  description: "Explore stay details, room capacity, amenities, and reserve your dates.",
};

export const instant = false;

export default async function HotelDetailsPage({ params }: HotelDetailsPageProps) {
  const { id } = await params;

  return (
    <PlatformShell>
      <HotelDetailsView id={id} />
    </PlatformShell>
  );
}
