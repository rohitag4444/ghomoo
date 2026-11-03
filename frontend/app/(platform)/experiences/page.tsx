import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import ExperienceExplorer from "@/src/features/experiences/ExperienceExplorer";
import { mockExperiences } from "@/src/data/experiences";

export const metadata: Metadata = {
  title: "Experiences | Ghoomo",
  description: "Find food, craft, culture, adventure, and local stories across India.",
};

export default function ExperiencesPage() {
  return <PlatformShell eyebrow="More than sightseeing" title="Find the feeling of a place." description="Choose a day that could only happen here: a family kitchen, a forest path, a dawn on the river, or a story shared by someone who calls it home."><ExperienceExplorer experiences={mockExperiences} /></PlatformShell>;
}
