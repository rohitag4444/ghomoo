import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import GuideExperienceManager from "@/src/features/dashboard/GuideExperienceManager";
export default function GuideExperiencesPage() { return <PlatformShell><DashboardFrame role="guide" eyebrow="What you offer" title="Experiences"><GuideExperienceManager /></DashboardFrame></PlatformShell>; }
