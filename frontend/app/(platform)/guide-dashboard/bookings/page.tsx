import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { GuideBookingsView } from "@/src/features/dashboard/GuideViews";
export default function GuideBookingsPage() { return <PlatformShell><DashboardFrame role="guide" eyebrow="Welcome people well" title="Bookings"><GuideBookingsView /></DashboardFrame></PlatformShell>; }
