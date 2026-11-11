import type { Metadata } from "next";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { HotelOwnerOverview } from "@/src/features/dashboard/HotelOwnerViews";

export const metadata: Metadata = {
  title: "Hotel Partner Dashboard | Ghoomo",
  description: "Manage hotel listings, guest reservations, and hosting performance.",
};

export default function HotelDashboardPage() {
  return (
    <DashboardFrame
      role="owner"
      eyebrow="Hospitality workspace"
      title="Hotel Partner Dashboard"
    >
      <HotelOwnerOverview />
    </DashboardFrame>
  );
}

