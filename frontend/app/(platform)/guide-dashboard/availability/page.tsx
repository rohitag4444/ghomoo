import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { GuideAvailabilityView } from "@/src/features/dashboard/GuideViews";
export default function GuideAvailabilityPage() { return <PlatformShell><DashboardFrame role="guide" eyebrow="Make room for good plans" title="Availability"><GuideAvailabilityView /></DashboardFrame></PlatformShell>; }
