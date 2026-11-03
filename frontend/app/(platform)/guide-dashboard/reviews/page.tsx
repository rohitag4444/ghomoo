import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { GuideReviewsView } from "@/src/features/dashboard/GuideViews";
export default function GuideReviewsPage() { return <PlatformShell><DashboardFrame role="guide" eyebrow="What travellers remember" title="Reviews"><GuideReviewsView /></DashboardFrame></PlatformShell>; }
