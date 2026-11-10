import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import GuideOpenRequestsView from "@/src/features/dashboard/GuideOpenRequestsView";

export default function GuideRequestsPage() {
  return (
    <PlatformShell>
      <DashboardFrame
        role="guide"
        eyebrow="Direct opportunities"
        title="Traveller Requests"
      >
        <GuideOpenRequestsView />
      </DashboardFrame>
    </PlatformShell>
  );
}

