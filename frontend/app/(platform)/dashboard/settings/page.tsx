import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { TravellerSettingsView } from "@/src/features/dashboard/TravellerViews";
export default function DashboardSettingsPage() { return <PlatformShell><DashboardFrame role="traveller" eyebrow="Control your space" title="Settings"><TravellerSettingsView /></DashboardFrame></PlatformShell>; }
