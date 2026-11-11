import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import PropertyBookingConfirmation from "@/src/features/hotels/PropertyBookingConfirmation";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "Stay Reservation Confirmed | Ghoomo",
  description: "Your hotel booking reference and reservation confirmation.",
};

export const instant = false;

export default async function PropertyBookingConfirmationPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <PlatformShell>
      <PropertyBookingConfirmation bookingId={id} />
    </PlatformShell>
  );
}
