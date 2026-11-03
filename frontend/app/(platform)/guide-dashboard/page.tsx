import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { GuideOverview } from "@/src/features/dashboard/GuideViews";
export const metadata: Metadata = { title: "Guide dashboard | Ghoomo" };
export default function GuideDashboardPage() { return <PlatformShell><DashboardFrame role="guide" eyebrow="Your guide space" title="Make the local feel personal."><GuideOverview /></DashboardFrame></PlatformShell>; }
