import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { TravellerProfileView } from "@/src/features/dashboard/TravellerViews";
export default function DashboardProfilePage() { return <PlatformShell><DashboardFrame role="traveller" eyebrow="Your Ghoomo profile" title="Profile"><TravellerProfileView /></DashboardFrame></PlatformShell>; }
