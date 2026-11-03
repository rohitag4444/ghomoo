import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PlatformShell from "@/src/components/layout/PlatformShell";
import GuideProfileView from "@/src/features/guides/GuideProfileView";
import { getGuideBySlug, mockGuides } from "@/src/data/guides";

interface GuidePageProps { params: Promise<{ slug: string }> }
export function generateStaticParams() { return mockGuides.map((guide) => ({ slug: guide.slug })); }
export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> { const { slug } = await params; const guide = getGuideBySlug(slug); return { title: guide ? `${guide.name} | Ghoomo` : "Guide | Ghoomo", description: guide?.shortIntro }; }
export default async function GuidePage({ params }: GuidePageProps) { const { slug } = await params; const guide = getGuideBySlug(slug); if (!guide) notFound(); return <PlatformShell><GuideProfileView guide={guide} /></PlatformShell>; }
