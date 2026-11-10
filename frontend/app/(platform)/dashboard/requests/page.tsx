import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import TravellerGuideRequestsView from "@/src/features/dashboard/TravellerGuideRequestsView";

export default function DashboardRequestsPage() {
  return (
    <PlatformShell>
      <DashboardFrame
        role="traveller"
        eyebrow="Personalized exploration"
        title="Guide Requests"
      >
        <TravellerGuideRequestsView />
      </DashboardFrame>
    </PlatformShell>
  );
}

