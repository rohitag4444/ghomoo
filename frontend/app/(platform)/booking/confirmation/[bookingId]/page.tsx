import PlatformShell from "@/src/components/layout/PlatformShell";
import BookingConfirmation from "@/src/features/bookings/BookingConfirmation";

interface ConfirmationPageProps { params: Promise<{ bookingId: string }> }
export const instant = false;
export default async function BookingConfirmationPage({ params }: ConfirmationPageProps) { const { bookingId } = await params; return <PlatformShell><BookingConfirmation bookingId={bookingId} /></PlatformShell>; }
