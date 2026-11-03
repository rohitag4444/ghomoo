import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import GuideExplorer from "@/src/features/guides/GuideExplorer";
import { mockGuides } from "@/src/data/guides";

export const metadata: Metadata = { title: "Local guides | Ghoomo", description: "Meet local people who can help you travel India with more context." };

export default function GuidesPage() { return <PlatformShell eyebrow="The people behind the places" title="Find your local point of view." description="A good guide does more than show you around. They help a place make sense, then leave room for you to find your own way through it."><GuideExplorer guides={mockGuides} /></PlatformShell>; }
