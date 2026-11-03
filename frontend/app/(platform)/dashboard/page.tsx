import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { TravellerOverview } from "@/src/features/dashboard/TravellerViews";
export const metadata: Metadata = { title: "Traveller dashboard | Ghoomo" };
export default function DashboardPage() { return <PlatformShell><DashboardFrame role="traveller" eyebrow="Your Ghoomo space" title="Your travel, held lightly."><TravellerOverview /></DashboardFrame></PlatformShell>; }
