"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Property } from "@/src/types/models";
import { propertyService } from "@/src/services/property.service";
import { propertyBookingService } from "@/src/services/propertyBooking.service";
import { useAuth } from "@/src/context/AuthContext";
import { formatPrice } from "@/src/utils/format";
import { ApiError } from "@/src/services/api/client";
import {
  DEFAULT_HOTEL_COVER,
  getSafeHotelImageUrl,
} from "@/src/utils/image";

interface HotelDetailsViewProps {
  id: string;
}

export default function HotelDetailsView({ id }: HotelDetailsViewProps) {
  const router = useRouter();
  const { session, loading: authLoading } = useAuth();

  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Gallery state
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const [photoError, setPhotoError] = useState(false);

  // Booking Widget State
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfterTomorrow = new Date();
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);

  const tomorrowStr = tomorrow.toISOString().split("T")[0];
  const dayAfterTomorrowStr = dayAfterTomorrow.toISOString().split("T")[0];

  const [checkIn, setCheckIn] = useState(tomorrowStr);
  const [checkOut, setCheckOut] = useState(dayAfterTomorrowStr);
  const [guests, setGuests] = useState(1);
  const [specialRequests, setSpecialRequests] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchProperty() {
      setLoading(true);
      setError(null);
      try {
        const res = await propertyService.getPropertyById(id);
        if (isMounted) {
          setProperty(res.property);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof ApiError ? err.message : "Stay not found or unavailable.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    void fetchProperty();
    return () => {
      isMounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="platform-container" style={{ padding: "80px 20px", textAlign: "center" }}>
        <div className="status-indicator-spinner" style={{ margin: "0 auto 16px auto" }} />
        <p style={{ color: "#666" }}>Loading stay details…</p>
      </main>
    );
  }

  if (error || !property) {
    return (
      <main className="platform-container" style={{ padding: "80px 20px", textAlign: "center" }}>
        <h1 style={{ fontFamily: "var(--font-playfair, Georgia, serif)", color: "#173D32" }}>
          Stay not found
        </h1>
        <p style={{ color: "#666", marginBottom: "24px" }}>
          {error || "The requested stay is unavailable or no longer listed."}
        </p>
        <Link className="platform-button platform-button-primary" href="/hotels">
          Browse all stays ↗
        </Link>
      </main>
    );
  }

  // Calculate nights
  const checkInDate = new Date(`${checkIn}T00:00:00`);
  const checkOutDate = new Date(`${checkOut}T00:00:00`);
  const diffTime = checkOutDate.getTime() - checkInDate.getTime();
  const calculatedNights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  const totalPrice = calculatedNights * property.pricePerDay;

  const rawPhotos =
    property.photos && property.photos.length > 0
      ? property.photos
      : property.images && property.images.length > 0
        ? property.images
        : [DEFAULT_HOTEL_COVER];

  const photos = rawPhotos.map((p) => getSafeHotelImageUrl(p));

  const city = property.location?.city || property.city || "India";
  const state = property.location?.state || property.state || "";
  const address = property.location?.address || property.address || `${city}${state ? `, ${state}` : ""}`;
  const maxGuests = property.capacity?.maxGuests ?? property.maxGuests ?? 2;
  const bedrooms = property.capacity?.bedrooms ?? 1;
  const bathrooms = property.capacity?.bathrooms ?? 1;
  const checkInTime = property.policies?.checkInTime || property.checkInTime || "14:00";
  const checkOutTime = property.policies?.checkOutTime || property.checkOutTime || "11:00";

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      router.push(`/login?redirect=/hotels/${property._id}`);
      return;
    }

    if (calculatedNights <= 0 || checkOut <= checkIn) {
      setBookingError("Check-out date must be at least one day after check-in.");
      return;
    }

    setBookingLoading(true);
    setBookingError(null);

    try {
      const res = await propertyBookingService.createBooking({
        propertyId: property._id,
        checkIn,
        checkOut,
        guests,
        specialRequests: specialRequests.trim() || undefined,
      });

      // Redirect to confirmation page
      router.push(`/booking/property/confirmation/${res.booking._id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setBookingError(err.message);
      } else {
        setBookingError(err instanceof Error ? err.message : "Failed to complete reservation.");
      }
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <main className="platform-container" style={{ paddingBottom: "80px" }}>
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" style={{ margin: "20px 0 16px 0", fontSize: "13px", color: "#666" }}>
        <Link href="/hotels" style={{ color: "var(--platform-forest, #173D32)", textDecoration: "none" }}>
          Hotels &amp; Stays
        </Link>
        <span style={{ margin: "0 8px" }}>›</span>
        <span>{city}</span>
        <span style={{ margin: "0 8px" }}>›</span>
        <span style={{ color: "#333", fontWeight: 500 }}>{property.name}</span>
      </nav>

      {/* Header Info */}
      <div style={{ marginBottom: "20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
          <span
            style={{
              background: "#E88A43",
              color: "#ffffff",
              fontSize: "11px",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              padding: "4px 10px",
              borderRadius: "4px",
            }}
          >
            {property.propertyType}
          </span>
          <span style={{ fontSize: "13px", color: "var(--platform-muted, #666)" }}>
            📍 {address}
          </span>
        </div>
        <h1
          style={{
            fontSize: "34px",
            margin: "0 0 10px 0",
            fontFamily: "var(--font-playfair, Georgia, serif)",
            color: "var(--platform-forest, #173D32)",
          }}
        >
          {property.name}
        </h1>
        <p style={{ margin: 0, fontSize: "15px", color: "var(--platform-body, #444)" }}>
          Hosted in {city} · {maxGuests} max guests · {bedrooms} bedrooms · {bathrooms} bathrooms
        </p>
      </div>

      {/* Gallery Section */}
      <section style={{ marginBottom: "36px" }} aria-label="Photo gallery">
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "440px",
            borderRadius: "8px",
            overflow: "hidden",
            background: "#dfe4da",
            marginBottom: "12px",
          }}
        >
          <Image
            src={photoError ? DEFAULT_HOTEL_COVER : photos[selectedPhotoIndex] || DEFAULT_HOTEL_COVER}
            alt={`${property.name} - Photo ${selectedPhotoIndex + 1}`}
            fill
            priority
            sizes="(max-width: 1200px) 100vw, 1200px"
            style={{ objectFit: "cover" }}
            onError={() => setPhotoError(true)}
          />
        </div>

        {photos.length > 1 && (
          <div style={{ display: "flex", gap: "10px", overflowX: "auto", paddingBottom: "6px" }}>
            {photos.map((photo: string, index: number) => (
              <button
                key={photo + index}
                type="button"
                onClick={() => {
                  setPhotoError(false);
                  setSelectedPhotoIndex(index);
                }}
                style={{
                  position: "relative",
                  width: "90px",
                  height: "64px",
                  borderRadius: "4px",
                  overflow: "hidden",
                  border: selectedPhotoIndex === index ? "2px solid #E88A43" : "2px solid transparent",
                  opacity: selectedPhotoIndex === index ? 1 : 0.65,
                  cursor: "pointer",
                  padding: 0,
                  flexShrink: 0,
                }}
              >
                <Image src={photo} alt="" fill sizes="90px" style={{ objectFit: "cover" }} />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Two-Column Grid: Details Left, Booking Widget Right */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "48px",
          alignItems: "start",
        }}
      >
        {/* Left Column: Description, Amenities, Policies */}
        <div>
          {/* Capacity summary chips */}
          <div
            style={{
              display: "flex",
              gap: "16px",
              padding: "16px 20px",
              background: "var(--platform-card, #fbf9f5)",
              border: "1px solid var(--platform-line, #eee)",
              borderRadius: "8px",
              marginBottom: "28px",
            }}
          >
            <div>
              <div style={{ fontSize: "12px", color: "#666" }}>Capacity</div>
              <strong style={{ fontSize: "15px" }}>Up to {maxGuests} guests</strong>
            </div>
            <div style={{ borderLeft: "1px solid #ddd", paddingLeft: "16px" }}>
              <div style={{ fontSize: "12px", color: "#666" }}>Bedrooms</div>
              <strong style={{ fontSize: "15px" }}>{bedrooms} rooms</strong>
            </div>
            <div style={{ borderLeft: "1px solid #ddd", paddingLeft: "16px" }}>
              <div style={{ fontSize: "12px", color: "#666" }}>Bathrooms</div>
              <strong style={{ fontSize: "15px" }}>{bathrooms} private</strong>
            </div>
          </div>

          {/* Description */}
          <section style={{ marginBottom: "32px" }}>
            <h2
              style={{
                fontSize: "22px",
                fontFamily: "var(--font-playfair, Georgia, serif)",
                color: "var(--platform-forest, #173D32)",
                marginBottom: "12px",
              }}
            >
              About this stay
            </h2>
            <div
              style={{
                lineHeight: "1.7",
                color: "var(--platform-body, #333)",
                fontSize: "15px",
                whiteSpace: "pre-line",
              }}
            >
              {property.description}
            </div>
          </section>

          {/* Amenities */}
          <section style={{ marginBottom: "32px", borderTop: "1px solid var(--platform-line, #eee)", paddingTop: "24px" }}>
            <h2
              style={{
                fontSize: "22px",
                fontFamily: "var(--font-playfair, Georgia, serif)",
                color: "var(--platform-forest, #173D32)",
                marginBottom: "16px",
              }}
            >
              Amenities &amp; Features
            </h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                gap: "12px",
              }}
            >
              {property.amenities.map((amenity) => (
                <div
                  key={amenity}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "14px",
                    color: "var(--platform-body, #444)",
                  }}
                >
                  <span style={{ color: "#173D32", fontWeight: "bold" }}>✓</span>
                  <span>{amenity}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Policies & Rules */}
          <section style={{ borderTop: "1px solid var(--platform-line, #eee)", paddingTop: "24px" }}>
            <h2
              style={{
                fontSize: "22px",
                fontFamily: "var(--font-playfair, Georgia, serif)",
                color: "var(--platform-forest, #173D32)",
                marginBottom: "16px",
              }}
            >
              Stay Policies &amp; Rules
            </h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "16px",
                marginBottom: "16px",
              }}
            >
              <div style={{ padding: "12px 16px", background: "#f9f9f9", borderRadius: "6px" }}>
                <span style={{ fontSize: "12px", color: "#666" }}>Check-in time</span>
                <p style={{ margin: "4px 0 0 0", fontWeight: 600 }}>{checkInTime}</p>
              </div>
              <div style={{ padding: "12px 16px", background: "#f9f9f9", borderRadius: "6px" }}>
                <span style={{ fontSize: "12px", color: "#666" }}>Check-out time</span>
                <p style={{ margin: "4px 0 0 0", fontWeight: 600 }}>{checkOutTime}</p>
              </div>
            </div>
            {property.policies?.cancellationPolicy && (
              <p style={{ fontSize: "13px", color: "#555", lineHeight: "1.5" }}>
                <strong>Cancellation policy:</strong> {property.policies.cancellationPolicy}
              </p>
            )}
            {property.policies?.houseRules && (
              <p style={{ fontSize: "13px", color: "#555", lineHeight: "1.5" }}>
                <strong>House rules:</strong> {property.policies.houseRules}
              </p>
            )}
          </section>
        </div>

        {/* Right Column: Sticky Booking Widget */}
        <div style={{ position: "sticky", top: "90px" }}>
          <div
            style={{
              border: "1px solid var(--platform-line, #ddd)",
              borderRadius: "12px",
              padding: "24px",
              background: "var(--platform-card, #ffffff)",
              boxShadow: "0 10px 30px rgba(0, 0, 0, 0.06)",
            }}
          >
            {/* Price Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "20px" }}>
              <div>
                <span style={{ fontSize: "26px", fontWeight: "bold", color: "var(--platform-forest, #173D32)" }}>
                  {formatPrice(property.pricePerDay)}
                </span>
                <span style={{ fontSize: "14px", color: "#666" }}> / night</span>
              </div>
              <span style={{ fontSize: "12px", color: "#275e46", background: "#eef7f2", padding: "3px 8px", borderRadius: "4px" }}>
                Verified Stay
              </span>
            </div>

            {bookingError && (
              <div
                style={{
                  padding: "12px",
                  background: "#fdf2f0",
                  border: "1px solid #fad2cf",
                  color: "#9b2c1f",
                  borderRadius: "6px",
                  fontSize: "13px",
                  marginBottom: "16px",
                }}
                role="alert"
              >
                ⚠️ {bookingError}
              </div>
            )}

            <form onSubmit={handleBooking}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "14px" }}>
                <label className="platform-field-label">
                  Check-in
                  <input
                    type="date"
                    min={tomorrowStr}
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    required
                  />
                </label>
                <label className="platform-field-label">
                  Check-out
                  <input
                    type="date"
                    min={checkIn}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    required
                  />
                </label>
              </div>

              <div style={{ marginBottom: "14px" }}>
                <label className="platform-field-label">
                  Guests
                  <select
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                  >
                    {Array.from({ length: maxGuests }, (_, i) => i + 1).map((num) => (
                      <option key={num} value={num}>
                        {num} guest{num > 1 ? "s" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ marginBottom: "14px" }}>
                <label className="platform-field-label">
                  Contact Phone (Optional)
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                  />
                </label>
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label className="platform-field-label">
                  Special Requests (Optional)
                  <textarea
                    rows={2}
                    placeholder="E.g., early check-in inquiry, quiet room preference…"
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                  />
                </label>
              </div>

              {/* Price Calculation Summary */}
              <div
                style={{
                  borderTop: "1px solid var(--platform-line, #eee)",
                  borderBottom: "1px solid var(--platform-line, #eee)",
                  padding: "14px 0",
                  marginBottom: "18px",
                  fontSize: "14px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                  <span>
                    {formatPrice(property.pricePerDay)} × {calculatedNights} night{calculatedNights > 1 ? "s" : ""}
                  </span>
                  <span>{formatPrice(totalPrice)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", color: "#666", fontSize: "12px" }}>
                  <span>Taxes and platform fees</span>
                  <span>Included</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold", fontSize: "16px", marginTop: "10px", color: "#173D32" }}>
                  <span>Total Amount</span>
                  <span>{formatPrice(totalPrice)}</span>
                </div>
              </div>

              {/* Action Button */}
              {authLoading ? (
                <button type="button" className="platform-button" disabled style={{ width: "100%" }}>
                  Checking authentication…
                </button>
              ) : session ? (
                <button
                  type="submit"
                  className="platform-button platform-button-primary"
                  style={{ width: "100%", padding: "12px", fontSize: "15px" }}
                  disabled={bookingLoading}
                >
                  {bookingLoading ? "Reserving stay…" : "Confirm Reservation ↗"}
                </button>
              ) : (
                <Link
                  href={`/login?redirect=/hotels/${property._id}`}
                  className="platform-button platform-button-primary"
                  style={{ display: "block", textAlign: "center", width: "100%", padding: "12px", fontSize: "15px" }}
                >
                  Sign in to reserve ↗
                </Link>
              )}

              <p style={{ textAlign: "center", fontSize: "12px", color: "#777", margin: "12px 0 0 0" }}>
                Instant confirmation directly synced with hotel host.
              </p>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
