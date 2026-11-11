import type { Metadata } from "next";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { HotelOwnerProfileView } from "@/src/features/dashboard/HotelOwnerViews";

export const metadata: Metadata = {
  title: "Host Profile | Hotel Dashboard | Ghoomo",
  description: "View your hospitality host credentials and account info.",
};

export default function HotelOwnerProfilePage() {
  return (
    <DashboardFrame
      role="owner"
      eyebrow="Account details"
      title="Host Profile"
    >
      <HotelOwnerProfileView />
    </DashboardFrame>
  );
}

