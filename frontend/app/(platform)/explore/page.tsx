import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import DestinationExplorer from "@/src/features/destinations/DestinationExplorer";
import { mockDestinations } from "@/src/data/destinations";

export const metadata: Metadata = {
  title: "Explore destinations | Ghoomo",
  description: "Find Indian destinations shaped by local stories, people, and experiences.",
};

export default function ExplorePage() {
  return (
    <PlatformShell
      eyebrow="The journey starts here"
      title="Find a place that feels like yours."
      description="Search beyond the obvious. Explore destinations through their neighbourhoods, flavours, rituals, and the people who call them home."
    >
      <DestinationExplorer destinations={mockDestinations} />
    </PlatformShell>
  );
}
