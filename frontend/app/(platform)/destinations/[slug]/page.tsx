import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PlatformShell from "@/src/components/layout/PlatformShell";
import DestinationDetailView from "@/src/features/destinations/DestinationDetailView";
import { getDestinationBySlug, mockDestinations } from "@/src/data/destinations";

interface DestinationPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return mockDestinations.map((destination) => ({ slug: destination.slug }));
}

export async function generateMetadata({ params }: DestinationPageProps): Promise<Metadata> {
  const { slug } = await params;
  const destination = getDestinationBySlug(slug);

  return {
    title: destination ? `${destination.name} | Ghoomo` : "Destination | Ghoomo",
    description: destination?.shortDescription,
  };
}

export default async function DestinationPage({ params }: DestinationPageProps) {
  const { slug } = await params;
  const destination = getDestinationBySlug(slug);

  if (!destination) notFound();

  return (
    <PlatformShell>
      <DestinationDetailView destination={destination} />
    </PlatformShell>
  );
}
