import type { Metadata } from "next";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { HotelOwnerBookingsView } from "@/src/features/dashboard/HotelOwnerViews";

export const metadata: Metadata = {
  title: "Reservations | Hotel Dashboard | Ghoomo",
  description: "Manage incoming and confirmed guest reservations.",
};

export default function HotelOwnerBookingsPage() {
  return (
    <DashboardFrame
      role="owner"
      eyebrow="Guest management"
      title="Guest Reservations"
    >
      <HotelOwnerBookingsView />
    </DashboardFrame>
  );
}

