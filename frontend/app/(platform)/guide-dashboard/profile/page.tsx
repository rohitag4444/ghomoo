import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { GuideProfileSettingsView } from "@/src/features/dashboard/GuideViews";
export default function GuideProfilePage() { return <PlatformShell><DashboardFrame role="guide" eyebrow="Your public story" title="Profile"><GuideProfileSettingsView /></DashboardFrame></PlatformShell>; }
