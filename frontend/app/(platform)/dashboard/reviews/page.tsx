import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { TravellerReviewsView } from "@/src/features/dashboard/TravellerViews";
export default function DashboardReviewsPage() { return <PlatformShell><DashboardFrame role="traveller" eyebrow="Your perspective matters" title="Reviews"><TravellerReviewsView /></DashboardFrame></PlatformShell>; }
