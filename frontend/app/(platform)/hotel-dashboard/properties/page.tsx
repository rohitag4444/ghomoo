import type { Metadata } from "next";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { HotelOwnerPropertiesView } from "@/src/features/dashboard/HotelOwnerViews";

export const metadata: Metadata = {
  title: "My Properties | Hotel Dashboard | Ghoomo",
  description: "View and manage your hotel and stay listings.",
};

export default function HotelOwnerPropertiesPage() {
  return (
    <DashboardFrame
      role="owner"
      eyebrow="My portfolio"
      title="Hotel &amp; Stay Listings"
    >
      <HotelOwnerPropertiesView />
    </DashboardFrame>
  );
}

