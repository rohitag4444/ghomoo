import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { GuideSettingsView } from "@/src/features/dashboard/GuideViews";
export default function GuideSettingsPage() { return <PlatformShell><DashboardFrame role="guide" eyebrow="Run your guide space" title="Settings"><GuideSettingsView /></DashboardFrame></PlatformShell>; }
