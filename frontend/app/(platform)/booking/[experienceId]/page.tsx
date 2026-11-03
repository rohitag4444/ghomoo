import { notFound } from "next/navigation";
import PlatformShell from "@/src/components/layout/PlatformShell";
import BookingFlow from "@/src/features/bookings/BookingFlow";
import { getExperienceById } from "@/src/data/experiences";

interface BookingPageProps { params: Promise<{ experienceId: string }> }
export const instant = false;
export default async function BookingPage({ params }: BookingPageProps) { const { experienceId } = await params; const experience = getExperienceById(experienceId); if (!experience) notFound(); return <PlatformShell><BookingFlow experience={experience} /></PlatformShell>; }
