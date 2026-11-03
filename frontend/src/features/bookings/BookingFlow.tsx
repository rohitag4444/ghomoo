"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDemoAuth } from "@/src/context/DemoAuthContext";
import type { Experience } from "@/src/types/models";
import { getGuideById } from "@/src/data/guides";
import { demoBookingService } from "@/src/services/demoBooking.service";
import { defaultTraveller } from "@/src/services/demoAuth.service";
import { formatPrice } from "@/src/utils/format";

export default function BookingFlow({ experience }: { experience: Experience }) {
  const router = useRouter();
  const { session } = useDemoAuth();
  const guide = getGuideById(experience.guideId);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [date, setDate] = useState(experience.availableDates[0] ?? "");
  const [time, setTime] = useState(experience.timeSlots[0] ?? "");
  const [travellers, setTravellers] = useState(1);
  const [requirements, setRequirements] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const serviceFee = Math.round(experience.price * travellers * 0.05);
  const taxes = Math.round((experience.price * travellers + serviceFee) * 0.09);
  const subtotal = experience.price * travellers;
  const total = subtotal + serviceFee + taxes;

  function continueToSummary(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!date || !time) { setError("Choose an available date and time."); return; }
    if (travellers < 1 || travellers > experience.maxGroupSize) { setError(`Choose between 1 and ${experience.maxGroupSize} travellers.`); return; }
    setError(""); setStep(2);
  }

  function confirmBooking() {
    setCreating(true);
    const traveller = session?.user ?? defaultTraveller;
    window.setTimeout(() => {
      const booking = demoBookingService.create({ experienceId: experience.id, guideId: experience.guideId, date, time, travellers, specialRequirements: requirements.trim(), subtotal, serviceFee, taxes, total, currency: experience.currency, travellerName: traveller.name, travellerEmail: traveller.email });
      router.push(`/booking/confirmation/${booking.id}`);
    }, 600);
  }

  return <main className="platform-container booking-page"><nav className="platform-breadcrumbs" aria-label="Breadcrumb"><Link href="/experiences">Experiences</Link><span aria-hidden="true">/</span><span aria-current="page">Book {experience.title}</span></nav><div className="booking-page-heading"><div><span className="platform-eyebrow">Demo booking flow</span><h1>Make a plan worth keeping.</h1><p>No payment is collected. This creates a clearly labelled local demo booking.</p></div><div className="booking-stepper" aria-label={`Step ${step} of 3`}>{[1, 2, 3].map((item) => <span className={item <= step ? "booking-step-active" : ""} key={item}><strong>{item}</strong>{item === 1 ? "Details" : item === 2 ? "Summary" : "Confirm"}</span>)}</div></div><div className="booking-layout"><section className="booking-main"><div className="booking-experience-summary"><Image src={experience.image} alt="" width={110} height={90} /><div><span className="platform-eyebrow">{experience.location}</span><h2>{experience.title}</h2><p>{formatPrice(experience.price)} / person · {experience.durationLabel}</p></div></div>{step === 1 ? <form className="booking-step-panel" onSubmit={continueToSummary}><div className="booking-step-heading"><span className="platform-eyebrow">Step 1 · Details</span><h2>Choose your moment.</h2><p>Availability is based on the guide&apos;s demo calendar.</p></div><fieldset className="booking-fieldset"><legend>Available dates</legend><div className="booking-date-options">{experience.availableDates.map((availableDate) => <label className={date === availableDate ? "booking-date-option booking-date-selected" : "booking-date-option"} key={availableDate}><input type="radio" name="booking-date" value={availableDate} checked={date === availableDate} onChange={() => setDate(availableDate)} /><strong>{new Date(`${availableDate}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short" })}</strong><span>{new Date(`${availableDate}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span></label>)}</div></fieldset><label className="platform-field-label" htmlFor="booking-time">Time<select id="booking-time" value={time} onChange={(event) => setTime(event.target.value)}>{experience.timeSlots.map((slot) => <option key={slot}>{slot}</option>)}</select></label><div className="traveller-stepper"><div><span className="platform-field-label">Number of travellers</span><small>Maximum group size: {experience.maxGroupSize}</small></div><div className="traveller-stepper-controls"><button type="button" onClick={() => setTravellers((value) => Math.max(1, value - 1))} aria-label="Remove traveller">−</button><strong>{travellers}</strong><button type="button" onClick={() => setTravellers((value) => Math.min(experience.maxGroupSize, value + 1))} aria-label="Add traveller">+</button></div></div><label className="platform-field-label" htmlFor="booking-requirements">Additional requirements <small>Optional</small><textarea id="booking-requirements" rows={4} value={requirements} onChange={(event) => setRequirements(event.target.value)} placeholder="Dietary needs, mobility considerations, or anything your guide should know" /></label>{error ? <p className="form-error" role="alert">{error}</p> : null}<button className="platform-button platform-button-primary booking-next-button" type="submit">Review summary <span aria-hidden="true">↗</span></button></form> : null}{step === 2 ? <section className="booking-step-panel"><div className="booking-step-heading"><span className="platform-eyebrow">Step 2 · Summary</span><h2>Check the shape of the day.</h2><p>Review the details before the final demo confirmation.</p></div><div className="booking-summary-list"><div><span>Date</span><strong>{new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</strong></div><div><span>Time</span><strong>{time}</strong></div><div><span>Travellers</span><strong>{travellers}</strong></div><div><span>Guide</span><strong>{guide?.name ?? "Local guide"}</strong></div><div><span>Requirements</span><strong>{requirements || "None added"}</strong></div></div><div className="booking-step-actions"><button className="platform-button platform-button-secondary" type="button" onClick={() => setStep(1)}>Back</button><button className="platform-button platform-button-primary" type="button" onClick={() => setStep(3)}>Continue to review <span aria-hidden="true">↗</span></button></div></section> : null}{step === 3 ? <section className="booking-step-panel"><div className="booking-step-heading"><span className="platform-eyebrow">Step 3 · Confirmation</span><h2>One last look.</h2><p>Your demo reference will appear after you confirm. No real reservation or payment is created.</p></div><div className="booking-review-callout"><span aria-hidden="true">◌</span><div><strong>Demo status</strong><p>This will be saved locally as a pending demo booking. Backend guide acceptance remains a separate step.</p></div></div><div className="booking-step-actions"><button className="platform-button platform-button-secondary" type="button" onClick={() => setStep(2)}>Back</button><button className="platform-button platform-button-primary" type="button" disabled={creating} onClick={confirmBooking}>{creating ? "Creating demo booking…" : "Create demo booking"} <span aria-hidden="true">↗</span></button></div></section> : null}</section><aside className="booking-price-card"><span className="platform-eyebrow">Your estimate</span><h2>{formatPrice(total)}</h2><p>Demo total for {travellers} traveller{travellers === 1 ? "" : "s"}.</p><div className="booking-price-lines"><div><span>{formatPrice(experience.price)} × {travellers}</span><strong>{formatPrice(subtotal)}</strong></div><div><span>Ghoomo service fee</span><strong>{formatPrice(serviceFee)}</strong></div><div><span>Taxes (demo)</span><strong>{formatPrice(taxes)}</strong></div><div className="booking-price-total"><span>Total</span><strong>{formatPrice(total)}</strong></div></div><p className="booking-price-note">Prices are illustrative demo data. No money will be charged.</p></aside></div></main>;
}
