import type { Metadata } from "next";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { HotelOwnerSettingsView } from "@/src/features/dashboard/HotelOwnerViews";

export const metadata: Metadata = {
  title: "Host Settings | Hotel Dashboard | Ghoomo",
  description: "Configure hospitality host preferences and notification settings.",
};

export default function HotelOwnerSettingsPage() {
  return (
    <DashboardFrame
      role="owner"
      eyebrow="Preferences"
      title="Host Settings"
    >
      <HotelOwnerSettingsView />
    </DashboardFrame>
  );
}

