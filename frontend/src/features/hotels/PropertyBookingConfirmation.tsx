"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { PropertyBooking, Property } from "@/src/types/models";
import { propertyBookingService } from "@/src/services/propertyBooking.service";
import { formatPrice } from "@/src/utils/format";
import { ApiError } from "@/src/services/api/client";
import {
  DEFAULT_HOTEL_COVER,
  getSafeHotelImageUrl,
} from "@/src/utils/image";

interface PropertyBookingConfirmationProps {
  bookingId: string;
}

export default function PropertyBookingConfirmation({
  bookingId,
}: PropertyBookingConfirmationProps) {
  const [booking, setBooking] = useState<PropertyBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [coverError, setCoverError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function fetchBooking() {
      setLoading(true);
      setError(null);
      try {
        const res = await propertyBookingService.getBookingById(bookingId);
        if (isMounted) {
          setBooking(res.booking);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof ApiError ? err.message : "Unable to load booking details."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    void fetchBooking();
    return () => {
      isMounted = false;
    };
  }, [bookingId]);

  if (loading) {
    return (
      <main className="platform-container booking-confirmation" style={{ textAlign: "center", padding: "80px 20px" }}>
        <div className="status-indicator-spinner" style={{ margin: "0 auto 16px auto" }} />
        <p style={{ color: "#666" }}>Retrieving reservation details…</p>
      </main>
    );
  }

  if (error || !booking) {
    return (
      <main className="platform-container booking-confirmation" style={{ textAlign: "center", padding: "80px 20px" }}>
        <span className="platform-eyebrow">Stay Reservation</span>
        <h1 style={{ fontFamily: "var(--font-playfair, Georgia, serif)", color: "#173D32" }}>
          Booking reference not found
        </h1>
        <p style={{ color: "#666", marginBottom: "24px" }}>
          {error || "We could not find the requested reservation."}
        </p>
        <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
          <Link className="platform-button platform-button-primary" href="/hotels">
            Browse stays ↗
          </Link>
          <Link className="platform-button platform-button-secondary" href="/dashboard/stays">
            My bookings
          </Link>
        </div>
      </main>
    );
  }

  const property = typeof booking.propertyId === "object" && booking.propertyId !== null
    ? (booking.propertyId as Property)
    : null;

  const rawCandidate =
    property?.photos && property.photos.length > 0
      ? property.photos[0]
      : property?.images?.[0];

  const coverImage = coverError
    ? DEFAULT_HOTEL_COVER
    : getSafeHotelImageUrl(rawCandidate);

  const propertyCity = property?.location?.city || property?.city || "";
  const propertyState = property?.location?.state || property?.state || "";

  const checkInDateFormatted = new Date(booking.checkIn).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const checkOutDateFormatted = new Date(booking.checkOut).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <main className="platform-container booking-confirmation">
      <div className="booking-confirmation-mark" aria-hidden="true" style={{ background: "#275e46", color: "#fff" }}>
        ✓
      </div>
      <span className="platform-eyebrow">Reservation confirmed</span>
      <h1 style={{ fontFamily: "var(--font-playfair, Georgia, serif)", color: "var(--platform-forest, #173D32)" }}>
        Your stay is booked and ready.
      </h1>
      <p className="booking-confirmation-lead">
        A confirmation has been recorded with the host. Please present your booking reference upon check-in.
      </p>

      {/* Booking reference banner */}
      <div className="booking-confirmation-reference" style={{ background: "#fbf9f5", border: "1px solid #ebd9c5" }}>
        <span>Booking Reference</span>
        <strong style={{ color: "#E88A43", letterSpacing: "0.05em", fontSize: "22px" }}>
          {booking.bookingReference}
        </strong>
        <small style={{ color: "#275e46", fontWeight: 600 }}>
          Status: {booking.status.toUpperCase()}
        </small>
      </div>

      {/* Details grid */}
      <div className="booking-confirmation-grid">
        <section>
          <span className="platform-eyebrow">Stay</span>
          <div style={{ display: "flex", gap: "12px", alignItems: "center", marginTop: "8px" }}>
            <div style={{ position: "relative", width: "64px", height: "64px", borderRadius: "6px", overflow: "hidden", flexShrink: 0 }}>
              <Image
                src={coverImage}
                alt=""
                fill
                sizes="64px"
                style={{ objectFit: "cover" }}
                onError={() => {
                  if (!coverError) {
                    setCoverError(true);
                  }
                }}
              />
            </div>
            <div>
              <h2 style={{ fontSize: "17px", margin: "0 0 2px 0" }}>{property?.name || "Stay"}</h2>
              <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
                {propertyCity ? `${propertyCity}${propertyState ? `, ${propertyState}` : ""}` : ""}
              </p>
            </div>
          </div>
        </section>

        <section>
          <span className="platform-eyebrow">Stay Dates &amp; Guests</span>
          <h2 style={{ fontSize: "16px", margin: "8px 0 4px 0" }}>
            {checkInDateFormatted} – {checkOutDateFormatted}
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
            {booking.days} night{booking.days > 1 ? "s" : ""} · {booking.guests} guest{booking.guests > 1 ? "s" : ""}
          </p>
        </section>

        <section>
          <span className="platform-eyebrow">Billing Summary</span>
          <h2 style={{ fontSize: "18px", margin: "8px 0 4px 0", color: "#173D32" }}>
            {formatPrice(booking.totalPrice)} total
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
            {formatPrice(booking.pricePerDay)} / night · All taxes included
          </p>
        </section>
      </div>

      {/* Action buttons */}
      <div className="booking-confirmation-actions" style={{ marginTop: "32px" }}>
        <Link className="platform-button platform-button-primary" href="/dashboard/stays">
          View stay in my dashboard <span aria-hidden="true">↗</span>
        </Link>
        <Link className="platform-button platform-button-secondary" href="/hotels">
          Browse more stays
        </Link>
      </div>
    </main>
  );
}
