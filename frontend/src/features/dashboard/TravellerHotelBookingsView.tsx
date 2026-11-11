"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { PropertyBooking, Property } from "@/src/types/models";
import { propertyBookingService } from "@/src/services/propertyBooking.service";
import { formatPrice } from "@/src/utils/format";
import { ApiError } from "@/src/services/api/client";
import EmptyState from "@/src/components/common/EmptyState";

const DEFAULT_COVER = "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80";

export default function TravellerHotelBookingsView() {
  const router = useRouter();
  const [bookings, setBookings] = useState<PropertyBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [notification, setNotification] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await propertyBookingService.getMyBookings();
      setBookings(res.bookings || []);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load hotel reservations."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchBookings();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchBookings]);

  const handleCancelBooking = async (id: string) => {
    setActionLoadingId(id);
    try {
      await propertyBookingService.cancelBooking(id, cancelReason.trim() || undefined);
      setNotification("Your reservation has been cancelled.");
      setCancellingId(null);
      setCancelReason("");
      setBookings((prev) =>
        prev.map((b) => (b._id === id ? { ...b, status: "cancelled" } : b))
      );
    } catch (err) {
      alert(
        err instanceof ApiError ? err.message : "Failed to cancel reservation."
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const getStatusBadge = (status: PropertyBooking["status"]) => {
    switch (status) {
      case "confirmed":
        return { bg: "#eef7f2", color: "#275e46", label: "Confirmed" };
      case "pending":
        return { bg: "#fff7eb", color: "#b45309", label: "Pending Host Confirmation" };
      case "cancelled":
        return { bg: "#f3f4f6", color: "#6b7280", label: "Cancelled" };
      case "rejected":
        return { bg: "#fdf2f0", color: "#9b2c1f", label: "Host Declined" };
      case "completed":
        return { bg: "#f0fdf4", color: "#166534", label: "Completed" };
      default:
        return { bg: "#f3f4f6", color: "#6b7280", label: status };
    }
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "24px",
        }}
      >
        <div>
          <h2 style={{ fontSize: "20px", margin: "0 0 4px 0", fontFamily: "var(--font-playfair, Georgia, serif)" }}>
            Hotel &amp; Stay Reservations
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "var(--platform-muted, #666)" }}>
            Review your upcoming and past boutique hotel and homestay bookings.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            className="platform-button platform-button-secondary"
            onClick={() => void fetchBookings()}
            disabled={loading}
            style={{ fontSize: "13px", padding: "8px 16px" }}
          >
            {loading ? "Refreshing…" : "Refresh"} <span aria-hidden="true">↻</span>
          </button>
          <Link
            href="/hotels"
            className="platform-button platform-button-primary"
            style={{ fontSize: "13px", padding: "8px 16px" }}
          >
            Browse stays ↗
          </Link>
        </div>
      </div>

      {notification && (
        <div
          style={{
            padding: "12px 16px",
            background: "#f2faf4",
            border: "1px solid #cfe3d4",
            color: "#275e46",
            borderRadius: "6px",
            fontSize: "13px",
            marginBottom: "20px",
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>✓ {notification}</span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#275e46" }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="dashboard-metrics" style={{ marginBottom: "28px" }}>
        <div className="dashboard-metric dashboard-metric-accent">
          <span>Total stays</span>
          <strong>{bookings.length}</strong>
          <small>All-time reservations</small>
        </div>
        <div className="dashboard-metric">
          <span>Confirmed</span>
          <strong>{bookings.filter((b) => b.status === "confirmed").length}</strong>
          <small>Upcoming &amp; active stays</small>
        </div>
        <div className="dashboard-metric">
          <span>Pending</span>
          <strong>{bookings.filter((b) => b.status === "pending").length}</strong>
          <small>Awaiting host response</small>
        </div>
      </div>

      {/* Loading State */}
      {loading && bookings.length === 0 && (
        <div style={{ padding: "60px 20px", textAlign: "center", color: "#666" }}>
          <div className="status-indicator-spinner" style={{ margin: "0 auto 16px auto" }} />
          <p>Retrieving your stay reservations…</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div style={{ padding: "20px", background: "#fdf2f0", border: "1px solid #fad2cf", color: "#9b2c1f", borderRadius: "6px", marginBottom: "20px" }}>
          <p style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      {/* Bookings List */}
      {!loading && bookings.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {bookings.map((booking) => {
            const badge = getStatusBadge(booking.status);
            const property = typeof booking.propertyId === "object" && booking.propertyId !== null
              ? (booking.propertyId as Property)
              : null;
            const propertyName = property?.name || "Stay";
            const propertyLocation = property?.location?.city
              ? `${property.location.city}${property.location.state ? `, ${property.location.state}` : ""}`
              : property?.city
                ? `${property.city}${property.state ? `, ${property.state}` : ""}`
                : "India";
            const propertyCover =
              (property?.photos && property.photos.length > 0
                ? property.photos[0]
                : property?.images?.[0]) || DEFAULT_COVER;

            const checkInFormatted = new Date(booking.checkIn).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            });
            const checkOutFormatted = new Date(booking.checkOut).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            });

            const isCancellable = booking.status === "pending" || booking.status === "confirmed";

            return (
              <div
                key={booking._id}
                style={{
                  border: "1px solid var(--platform-line, #e2e8f0)",
                  borderRadius: "8px",
                  padding: "20px",
                  background: "var(--platform-card, #ffffff)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: "12px",
                    marginBottom: "16px",
                  }}
                >
                  <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                    <div
                      style={{
                        position: "relative",
                        width: "80px",
                        height: "80px",
                        borderRadius: "6px",
                        overflow: "hidden",
                        flexShrink: 0,
                      }}
                    >
                      <Image src={propertyCover} alt="" fill sizes="80px" style={{ objectFit: "cover" }} />
                    </div>
                    <div>
                      <span
                        style={{
                          fontSize: "12px",
                          fontFamily: "monospace",
                          color: "#E88A43",
                          fontWeight: 600,
                          letterSpacing: "0.03em",
                        }}
                      >
                        {booking.bookingReference}
                      </span>
                      <h3 style={{ margin: "2px 0 4px 0", fontSize: "17px", fontFamily: "var(--font-playfair, Georgia, serif)" }}>
                        {property ? (
                          <Link href={`/hotels/${property._id}`} style={{ color: "inherit", textDecoration: "none" }}>
                            {propertyName}
                          </Link>
                        ) : (
                          propertyName
                        )}
                      </h3>
                      <p style={{ margin: 0, fontSize: "13px", color: "var(--platform-muted, #666)" }}>
                        📍 {propertyLocation}
                      </p>
                    </div>
                  </div>

                  <div>
                    <span
                      style={{
                        padding: "5px 12px",
                        borderRadius: "20px",
                        fontSize: "12px",
                        fontWeight: 600,
                        background: badge.bg,
                        color: badge.color,
                        display: "inline-block",
                      }}
                    >
                      {badge.label}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                    gap: "12px",
                    padding: "12px 16px",
                    background: "var(--platform-card, #fbf9f5)",
                    borderRadius: "6px",
                    fontSize: "13px",
                    marginBottom: "14px",
                  }}
                >
                  <div>
                    <span style={{ color: "#777", display: "block", fontSize: "11px" }}>CHECK-IN</span>
                    <strong>{checkInFormatted}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#777", display: "block", fontSize: "11px" }}>CHECK-OUT</span>
                    <strong>{checkOutFormatted}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#777", display: "block", fontSize: "11px" }}>DURATION</span>
                    <strong>{booking.days} night{booking.days > 1 ? "s" : ""}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#777", display: "block", fontSize: "11px" }}>GUESTS</span>
                    <strong>{booking.guests} guest{booking.guests > 1 ? "s" : ""}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#777", display: "block", fontSize: "11px" }}>TOTAL AMOUNT</span>
                    <strong style={{ color: "var(--platform-forest, #173D32)" }}>
                      {formatPrice(booking.totalPrice)}
                    </strong>
                  </div>
                </div>

                {booking.specialRequests && (
                  <p style={{ margin: "0 0 12px 0", fontSize: "13px", color: "#555" }}>
                    <strong>Special requests:</strong> {booking.specialRequests}
                  </p>
                )}

                {/* Cancel Reservation inline drawer */}
                {cancellingId === booking._id ? (
                  <div
                    style={{
                      borderTop: "1px solid #fee2e2",
                      paddingTop: "14px",
                      marginTop: "12px",
                    }}
                  >
                    <p style={{ margin: "0 0 8px 0", fontSize: "13px", color: "#991b1b", fontWeight: 600 }}>
                      Are you sure you want to cancel this reservation?
                    </p>
                    <input
                      type="text"
                      placeholder="Optional cancellation reason…"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: "13px",
                        border: "1px solid #ddd",
                        borderRadius: "4px",
                        marginBottom: "10px",
                      }}
                    />
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        type="button"
                        onClick={() => void handleCancelBooking(booking._id)}
                        disabled={actionLoadingId === booking._id}
                        className="platform-button"
                        style={{
                          background: "#dc2626",
                          color: "#fff",
                          border: "none",
                          padding: "6px 14px",
                          fontSize: "12px",
                        }}
                      >
                        {actionLoadingId === booking._id ? "Cancelling…" : "Confirm Cancellation"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCancellingId(null);
                          setCancelReason("");
                        }}
                        className="platform-button platform-button-secondary"
                        style={{ padding: "6px 14px", fontSize: "12px" }}
                      >
                        Keep reservation
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "12px" }}>
                    {isCancellable && (
                      <button
                        type="button"
                        onClick={() => setCancellingId(booking._id)}
                        className="platform-button platform-button-secondary"
                        style={{ fontSize: "12px", padding: "6px 12px", color: "#b91c1c" }}
                      >
                        Cancel reservation
                      </button>
                    )}
                    {property && (
                      <Link
                        href={`/hotels/${property._id}`}
                        className="platform-button platform-button-secondary"
                        style={{ fontSize: "12px", padding: "6px 12px" }}
                      >
                        View property ↗
                      </Link>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!loading && bookings.length === 0 && (
        <EmptyState
          title="No hotel reservations yet"
          description="When you reserve a verified boutique hotel or stay on Ghomoo, your itinerary and voucher details will appear here."
          actionLabel="Explore stays across India"
          onAction={() => {
            router.push("/hotels");
          }}
        />
      )}
    </div>
  );
}
