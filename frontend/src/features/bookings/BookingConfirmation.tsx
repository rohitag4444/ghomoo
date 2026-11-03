"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { getExperienceById } from "@/src/data/experiences";
import { getGuideById } from "@/src/data/guides";
import { demoBookingService } from "@/src/services/demoBooking.service";
import { formatPrice } from "@/src/utils/format";
import type { DemoBooking } from "@/src/types/models";

function subscribe(callback: () => void) { window.addEventListener("ghoomo-demo-data-change", callback); return () => window.removeEventListener("ghoomo-demo-data-change", callback); }

export default function BookingConfirmation({ bookingId }: { bookingId: string }) {
  const booking = useSyncExternalStore(subscribe, () => demoBookingService.get(bookingId), () => undefined) as DemoBooking | undefined;
  if (!booking) return <main className="platform-container booking-confirmation"><span className="platform-eyebrow">Demo booking</span><h1>We could not find that reference.</h1><p>This browser may not have the local demo booking that created the link.</p><Link className="platform-button platform-button-primary" href="/experiences">Browse experiences <span aria-hidden="true">↗</span></Link></main>;
  const experience = getExperienceById(booking.experienceId);
  const guide = getGuideById(booking.guideId);
  return <main className="platform-container booking-confirmation"><div className="booking-confirmation-mark" aria-hidden="true">✓</div><span className="platform-eyebrow">Demo booking created</span><h1>Your next story has a placeholder.</h1><p className="booking-confirmation-lead">This is a local demo request, not a confirmed backend reservation. A guide would still need to accept it once the real booking service is connected.</p><div className="booking-confirmation-reference"><span>Demo reference</span><strong>{booking.reference}</strong><small>Status: {booking.status === "pending" ? "Pending guide response" : booking.status}</small></div><div className="booking-confirmation-grid"><section><span className="platform-eyebrow">Experience</span><h2>{experience?.title}</h2><p>{experience?.location}</p></section><section><span className="platform-eyebrow">When</span><h2>{new Date(`${booking.date}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</h2><p>{booking.time} · {booking.travellers} traveller{booking.travellers === 1 ? "" : "s"}</p></section><section><span className="platform-eyebrow">Guide</span><h2>{guide?.name}</h2><p>{formatPrice(booking.total)} demo total</p></section></div><div className="booking-confirmation-actions"><Link className="platform-button platform-button-primary" href="/dashboard/bookings">View my bookings <span aria-hidden="true">↗</span></Link><Link className="platform-button platform-button-secondary" href="/experiences">Keep exploring</Link></div></main>;
}
