import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { TravellerBookingsView } from "@/src/features/dashboard/TravellerViews";
export default function DashboardBookingsPage() { return <PlatformShell><DashboardFrame role="traveller" eyebrow="Your travel history" title="Bookings"><TravellerBookingsView /></DashboardFrame></PlatformShell>; }
