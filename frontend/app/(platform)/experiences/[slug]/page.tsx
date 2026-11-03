import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PlatformShell from "@/src/components/layout/PlatformShell";
import ExperienceDetailView from "@/src/features/experiences/ExperienceDetailView";
import { getExperienceBySlug, mockExperiences } from "@/src/data/experiences";

interface ExperiencePageProps { params: Promise<{ slug: string }> }

export function generateStaticParams() { return mockExperiences.map((experience) => ({ slug: experience.slug })); }

export async function generateMetadata({ params }: ExperiencePageProps): Promise<Metadata> {
  const { slug } = await params;
  const experience = getExperienceBySlug(slug);
  return { title: experience ? `${experience.title} | Ghoomo` : "Experience | Ghoomo", description: experience?.shortDescription };
}

export default async function ExperiencePage({ params }: ExperiencePageProps) {
  const { slug } = await params;
  const experience = getExperienceBySlug(slug);
  if (!experience) notFound();
  return <PlatformShell><ExperienceDetailView experience={experience} /></PlatformShell>;
}
