import type { Metadata } from "next";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import TravellerHotelBookingsView from "@/src/features/dashboard/TravellerHotelBookingsView";

export const metadata: Metadata = {
  title: "Hotel Bookings | Dashboard | Ghoomo",
  description: "View and manage your hotel and property reservations.",
};

export default function TravellerHotelBookingsPage() {
  return (
    <DashboardFrame
      role="traveller"
      eyebrow="My journeys"
      title="Hotel &amp; Stay Reservations"
    >
      <TravellerHotelBookingsView />
    </DashboardFrame>
  );
}

