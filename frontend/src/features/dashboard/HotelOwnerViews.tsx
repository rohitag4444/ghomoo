"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/src/context/AuthContext";
import type { Property, PropertyBooking, PropertyOwnerStats } from "@/src/types/models";
import { propertyService } from "@/src/services/property.service";
import { propertyBookingService } from "@/src/services/propertyBooking.service";
import { formatPrice } from "@/src/utils/format";
import { ApiError } from "@/src/services/api/client";
import EmptyState from "@/src/components/common/EmptyState";
import { getSafeHotelImageUrl } from "@/src/utils/image";

/* ------------------------------------------------------------------
   1. OVERVIEW
------------------------------------------------------------------ */
export function HotelOwnerOverview() {
  const { session } = useAuth();
  const [stats, setStats] = useState<PropertyOwnerStats | null>(null);
  const [recentBookings, setRecentBookings] = useState<PropertyBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, bookingsRes] = await Promise.all([
        propertyService.getOwnerStats(),
        propertyBookingService.getOwnerBookings({ limit: 5 }),
      ]);
      setStats(statsRes.stats);
      setRecentBookings(bookingsRes.bookings || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load owner overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchOverview();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchOverview]);

  return (
    <div>
      {/* Welcome Banner */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          padding: "24px",
          marginBottom: "28px",
          background: "linear-gradient(135deg, #173D32 0%, #204C3E 100%)",
          color: "#fff",
          borderRadius: "8px",
        }}
      >
        <div>
          <span style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.08em", color: "#E88A43" }}>
            Hospitality Partner Workspace
          </span>
          <h2 style={{ margin: "4px 0", fontSize: "24px", fontFamily: "var(--font-playfair, Georgia, serif)", color: "#F5F0E6" }}>
            Welcome back, {session?.user.name}
          </h2>
          <p style={{ margin: 0, fontSize: "14px", color: "rgba(245, 240, 230, 0.85)" }}>
            Monitor property approvals, traveller reservations, and hosting revenue.
          </p>
        </div>
        <div style={{ display: "flex", gap: "12px" }}>
          <button
            type="button"
            className="platform-button platform-button-secondary"
            onClick={() => void fetchOverview()}
            disabled={loading}
            style={{ color: "#fff", borderColor: "rgba(255,255,255,0.3)" }}
          >
            {loading ? "Refreshing…" : "Refresh"} ↻
          </button>
          <Link
            href="/list-your-hotel"
            className="platform-button"
            style={{ background: "#E88A43", color: "#fff", border: "none" }}
          >
            + Add new stay ↗
          </Link>
        </div>
      </div>

      {error && (
        <div style={{ padding: "16px", background: "#fdf2f0", border: "1px solid #fad2cf", color: "#9b2c1f", borderRadius: "6px", marginBottom: "20px" }}>
          {error}
        </div>
      )}

      {/* Metrics Row */}
      <div className="dashboard-metrics" style={{ marginBottom: "32px" }}>
        <div className="dashboard-metric dashboard-metric-accent">
          <span>Gross Earnings</span>
          <strong>{formatPrice(stats?.totalEarnings || 0)}</strong>
          <small>Confirmed reservations</small>
        </div>
        <div className="dashboard-metric">
          <span>Active Properties</span>
          <strong>{stats?.approvedProperties || 0}</strong>
          <small>{stats?.pendingProperties || 0} awaiting admin approval</small>
        </div>
        <div className="dashboard-metric">
          <span>Confirmed Stays</span>
          <strong>{stats?.confirmedBookings || 0}</strong>
          <small>{stats?.pendingBookings || 0} pending requests</small>
        </div>
        <div className="dashboard-metric">
          <span>Total Requests</span>
          <strong>{stats?.totalBookings || 0}</strong>
          <small>All-time bookings</small>
        </div>
      </div>

      {/* Recent Reservations */}
      <div style={{ marginTop: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "16px" }}>
          <h3 style={{ margin: 0, fontSize: "18px", fontFamily: "var(--font-playfair, Georgia, serif)" }}>
            Recent Reservation Inquiries
          </h3>
          <Link href="/hotel-dashboard/bookings" style={{ fontSize: "13px", color: "var(--platform-forest, #173D32)", fontWeight: 500 }}>
            View all reservations ↗
          </Link>
        </div>

        {recentBookings.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {recentBookings.map((b) => (
              <div
                key={b._id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                  padding: "16px 20px",
                  background: "var(--platform-card, #fff)",
                  border: "1px solid var(--platform-line, #eee)",
                  borderRadius: "6px",
                }}
              >
                <div>
                  <span style={{ fontSize: "11px", fontFamily: "monospace", color: "#E88A43", fontWeight: 600 }}>
                    {b.bookingReference}
                  </span>
                  <div style={{ fontWeight: 600, fontSize: "15px", margin: "2px 0" }}>
                    {(b.propertyId as unknown as { name?: string })?.name || "Stay"}
                  </div>
                  <div style={{ fontSize: "13px", color: "#666" }}>
                    {new Date(b.checkIn).toLocaleDateString("en-IN", { month: "short", day: "numeric" })} – {new Date(b.checkOut).toLocaleDateString("en-IN", { month: "short", day: "numeric" })} ({b.days} nights · {b.guests} guests)
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: "bold", fontSize: "15px", color: "#173D32" }}>
                    {formatPrice(b.totalPrice)}
                  </div>
                  <span
                    style={{
                      display: "inline-block",
                      marginTop: "4px",
                      fontSize: "11px",
                      fontWeight: 600,
                      textTransform: "uppercase",
                      padding: "2px 8px",
                      borderRadius: "12px",
                      background: b.status === "confirmed" ? "#eef7f2" : b.status === "pending" ? "#fff7eb" : "#f3f4f6",
                      color: b.status === "confirmed" ? "#275e46" : b.status === "pending" ? "#b45309" : "#666",
                    }}
                  >
                    {b.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ padding: "40px 20px", textAlign: "center", background: "#fbf9f5", border: "1px dashed #ddd", borderRadius: "8px" }}>
            <p style={{ margin: "0 0 12px 0", color: "#666" }}>
              No reservation inquiries yet. Once your properties are approved, traveller bookings will appear here.
            </p>
            <Link href="/list-your-hotel" className="platform-button platform-button-primary" style={{ fontSize: "13px" }}>
              List your stay ↗
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
   2. MY PROPERTIES
------------------------------------------------------------------ */
export function HotelOwnerPropertiesView() {
  const router = useRouter();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await propertyService.getMyProperties();
      setProperties(res.properties || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load properties.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchProperties();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchProperties]);

  const getStatusBadge = (status: Property["verificationStatus"]) => {
    switch (status) {
      case "approved":
        return { bg: "#eef7f2", color: "#275e46", label: "Published & Active" };
      case "pending":
        return { bg: "#fff7eb", color: "#b45309", label: "Pending Admin Review" };
      case "rejected":
        return { bg: "#fdf2f0", color: "#9b2c1f", label: "Revision Requested" };
      default:
        return { bg: "#f3f4f6", color: "#6b7280", label: status };
    }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "24px" }}>
        <div>
          <h2 style={{ fontSize: "20px", margin: "0 0 4px 0", fontFamily: "var(--font-playfair, Georgia, serif)" }}>
            My Hotel &amp; Stay Listings
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "var(--platform-muted, #666)" }}>
            Manage your listed hotels, homestays, rates, and review statuses.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            className="platform-button platform-button-secondary"
            onClick={() => void fetchProperties()}
            disabled={loading}
            style={{ fontSize: "13px", padding: "8px 16px" }}
          >
            {loading ? "Refreshing…" : "Refresh"} ↻
          </button>
          <Link href="/list-your-hotel" className="platform-button platform-button-primary" style={{ fontSize: "13px", padding: "8px 16px" }}>
            + List another hotel ↗
          </Link>
        </div>
      </div>

      {error && (
        <div style={{ padding: "16px", background: "#fdf2f0", border: "1px solid #fad2cf", color: "#9b2c1f", borderRadius: "6px", marginBottom: "20px" }}>
          {error}
        </div>
      )}

      {loading && properties.length === 0 && (
        <div style={{ padding: "60px 20px", textAlign: "center", color: "#666" }}>
          <div className="status-indicator-spinner" style={{ margin: "0 auto 16px auto" }} />
          <p>Loading your properties…</p>
        </div>
      )}

      {!loading && properties.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {properties.map((prop) => {
            const badge = getStatusBadge(prop.verificationStatus);
            const rawCandidate =
              prop.photos && prop.photos.length > 0
                ? prop.photos[0]
                : prop.images?.[0];
            const cover = getSafeHotelImageUrl(rawCandidate);
            const city = prop.location?.city || prop.city || "India";
            const state = prop.location?.state || prop.state || "";
            const address = prop.location?.address || prop.address || `${city}${state ? `, ${state}` : ""}`;
            const maxGuests = prop.capacity?.maxGuests ?? prop.maxGuests ?? 2;
            const bedrooms = prop.capacity?.bedrooms ?? 1;
            const bathrooms = prop.capacity?.bathrooms ?? 1;

            return (
              <div
                key={prop._id}
                style={{
                  border: "1px solid var(--platform-line, #e2e8f0)",
                  borderRadius: "8px",
                  padding: "20px",
                  background: "var(--platform-card, #ffffff)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "16px",
                }}
              >
                <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                  <div style={{ position: "relative", width: "96px", height: "96px", borderRadius: "6px", overflow: "hidden", flexShrink: 0 }}>
                    <Image src={cover} alt="" fill sizes="96px" style={{ objectFit: "cover" }} />
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                      <span style={{ fontSize: "11px", fontWeight: 600, textTransform: "uppercase", background: "#f0f4f2", color: "#173D32", padding: "2px 6px", borderRadius: "3px" }}>
                        {prop.propertySubtype || prop.propertyType}
                      </span>
                      <span style={{ padding: "3px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: 600, background: badge.bg, color: badge.color }}>
                        {badge.label}
                      </span>
                    </div>
                    <h3 style={{ margin: "2px 0 4px 0", fontSize: "18px", fontFamily: "var(--font-playfair, Georgia, serif)" }}>
                      {prop.name}
                    </h3>
                    <p style={{ margin: "0 0 6px 0", fontSize: "13px", color: "#666" }}>
                      📍 {address}
                    </p>
                    <div style={{ fontSize: "12px", color: "#555" }}>
                      👥 {maxGuests} max guests · 🛏️ {bedrooms} beds · 🚿 {bathrooms} baths
                      {prop.rooms && prop.rooms.length > 0 ? ` · 🚪 ${prop.rooms.length} room types` : ""}
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "12px", color: "#666" }}>Nightly rate</div>
                  <strong style={{ fontSize: "18px", color: "#173D32" }}>
                    {formatPrice(prop.pricePerDay)}
                  </strong>
                  <div style={{ marginTop: "12px", display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                    {prop.verificationStatus === "approved" && (
                      <Link
                        href={`/hotels/${prop._id}`}
                        className="platform-button platform-button-secondary"
                        style={{ fontSize: "12px", padding: "6px 12px" }}
                      >
                        View public listing ↗
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && properties.length === 0 && (
        <EmptyState
          title="No properties listed yet"
          description="Register your boutique hotel, villa, or homestay to begin welcoming travellers across India."
          actionLabel="List your first property ↗"
          onAction={() => {
            router.push("/list-your-hotel");
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------
   3. RESERVATIONS MANAGEMENT
------------------------------------------------------------------ */
export function HotelOwnerBookingsView() {
  const [bookings, setBookings] = useState<PropertyBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "confirmed" | "rejected" | "cancelled">("all");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await propertyBookingService.getOwnerBookings();
      setBookings(res.bookings || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load reservations.");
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

  const handleRespond = async (id: string, decision: "confirmed" | "rejected") => {
    setActionLoadingId(id);
    try {
      await propertyBookingService.respondToBooking(id, decision);
      setNotification(`Reservation was successfully ${decision}.`);
      setBookings((prev) =>
        prev.map((b) => (b._id === id ? { ...b, status: decision } : b))
      );
    } catch (err) {
      alert(err instanceof ApiError ? err.message : `Failed to ${decision} booking.`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const filtered = bookings.filter((b) => (filter === "all" ? true : b.status === filter));

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "20px" }}>
        <div>
          <h2 style={{ fontSize: "20px", margin: "0 0 4px 0", fontFamily: "var(--font-playfair, Georgia, serif)" }}>
            Guest Reservations
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "var(--platform-muted, #666)" }}>
            Review, confirm, or decline booking requests for your properties.
          </p>
        </div>
        <button
          type="button"
          className="platform-button platform-button-secondary"
          onClick={() => void fetchBookings()}
          disabled={loading}
          style={{ fontSize: "13px", padding: "8px 16px" }}
        >
          {loading ? "Refreshing…" : "Refresh"} ↻
        </button>
      </div>

      {notification && (
        <div style={{ padding: "12px 16px", background: "#f2faf4", border: "1px solid #cfe3d4", color: "#275e46", borderRadius: "6px", fontSize: "13px", marginBottom: "20px", display: "flex", justifyContent: "space-between" }}>
          <span>✓ {notification}</span>
          <button type="button" onClick={() => setNotification(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "#275e46" }}>
            ✕
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="dashboard-tabs" role="tablist" style={{ marginBottom: "20px" }}>
        {(["all", "pending", "confirmed", "rejected", "cancelled"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            className={filter === tab ? "dashboard-tab-active" : ""}
            onClick={() => setFilter(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)} (
            {tab === "all" ? bookings.length : bookings.filter((b) => b.status === tab).length})
          </button>
        ))}
      </div>

      {loading && bookings.length === 0 && (
        <div style={{ padding: "60px 20px", textAlign: "center", color: "#666" }}>
          <div className="status-indicator-spinner" style={{ margin: "0 auto 16px auto" }} />
          <p>Loading guest reservations…</p>
        </div>
      )}

      {error && (
        <div style={{ padding: "16px", background: "#fdf2f0", border: "1px solid #fad2cf", color: "#9b2c1f", borderRadius: "6px", marginBottom: "20px" }}>
          {error}
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {filtered.map((b) => {
            const checkInFormatted = new Date(b.checkIn).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            });
            const checkOutFormatted = new Date(b.checkOut).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            });

            return (
              <div
                key={b._id}
                style={{
                  border: "1px solid var(--platform-line, #e2e8f0)",
                  borderRadius: "8px",
                  padding: "20px",
                  background: "var(--platform-card, #ffffff)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", marginBottom: "14px" }}>
                  <div>
                    <span style={{ fontSize: "11px", fontFamily: "monospace", color: "#E88A43", fontWeight: 600 }}>
                      {b.bookingReference}
                    </span>
                    <h3 style={{ margin: "2px 0", fontSize: "17px", fontFamily: "var(--font-playfair, Georgia, serif)" }}>
                      {(b.propertyId as unknown as { name?: string })?.name || "Stay"}
                    </h3>
                    <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
                      Guest: {(b.travellerId as unknown as { name?: string })?.name || "Traveller"}
                    </p>
                  </div>
                  <div>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: "12px",
                        fontSize: "12px",
                        fontWeight: 600,
                        textTransform: "uppercase",
                        background: b.status === "confirmed" ? "#eef7f2" : b.status === "pending" ? "#fff7eb" : "#f3f4f6",
                        color: b.status === "confirmed" ? "#275e46" : b.status === "pending" ? "#b45309" : "#666",
                      }}
                    >
                      {b.status}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                    gap: "10px",
                    padding: "12px 16px",
                    background: "var(--platform-card, #fbf9f5)",
                    borderRadius: "6px",
                    fontSize: "13px",
                    marginBottom: "14px",
                  }}
                >
                  <div>
                    <span style={{ color: "#777", display: "block", fontSize: "11px" }}>DATES</span>
                    <strong>{checkInFormatted} – {checkOutFormatted}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#777", display: "block", fontSize: "11px" }}>NIGHTS &amp; GUESTS</span>
                    <strong>{b.days} nights · {b.guests} guests</strong>
                  </div>
                  <div>
                    <span style={{ color: "#777", display: "block", fontSize: "11px" }}>TOTAL PAYOUT</span>
                    <strong style={{ color: "#173D32" }}>{formatPrice(b.totalPrice)}</strong>
                  </div>
                </div>

                {b.specialRequests && (
                  <p style={{ margin: "0 0 14px 0", fontSize: "13px", color: "#555" }}>
                    <strong>Guest request:</strong> {b.specialRequests}
                  </p>
                )}

                {b.status === "pending" && (
                  <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      onClick={() => void handleRespond(b._id, "rejected")}
                      disabled={actionLoadingId === b._id}
                      className="platform-button platform-button-secondary"
                      style={{ fontSize: "12px", padding: "7px 14px", color: "#b91c1c" }}
                    >
                      Decline request
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRespond(b._id, "confirmed")}
                      disabled={actionLoadingId === b._id}
                      className="platform-button platform-button-primary"
                      style={{ fontSize: "12px", padding: "7px 16px" }}
                    >
                      {actionLoadingId === b._id ? "Processing…" : "Accept & Confirm Reservation"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <EmptyState
          title={`No ${filter === "all" ? "" : filter} reservations`}
          description="Booking requests matching this filter will show up here as soon as guests place them."
          actionLabel="View all bookings"
          onAction={() => setFilter("all")}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------
   4. OWNER PROFILE
------------------------------------------------------------------ */
export function HotelOwnerProfileView() {
  const { session } = useAuth();

  return (
    <div style={{ maxWidth: "600px" }}>
      <h2 style={{ fontSize: "20px", margin: "0 0 8px 0", fontFamily: "var(--font-playfair, Georgia, serif)" }}>
        Hospitality Host Profile
      </h2>
      <p style={{ fontSize: "13px", color: "#666", marginBottom: "24px" }}>
        Your owner credentials and verified account details.
      </p>

      <div style={{ padding: "24px", background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "20px" }}>
          <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "#173D32", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", fontWeight: "bold" }}>
            {session?.user.name.charAt(0)}
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: "18px" }}>{session?.user.name}</h3>
            <p style={{ margin: "2px 0 0 0", fontSize: "13px", color: "#666" }}>{session?.user.email}</p>
          </div>
        </div>

        <div style={{ borderTop: "1px solid #eee", paddingTop: "16px", display: "flex", flexDirection: "column", gap: "12px", fontSize: "14px" }}>
          <div>
            <span style={{ color: "#777", display: "block", fontSize: "12px" }}>Account Role</span>
            <strong>{session?.user.role.toUpperCase()}</strong>
          </div>
          <div>
            <span style={{ color: "#777", display: "block", fontSize: "12px" }}>Account Status</span>
            <span style={{ color: "#166534", fontWeight: 600 }}>Active &amp; Verified</span>
          </div>
          <div>
            <span style={{ color: "#777", display: "block", fontSize: "12px" }}>Authentication Provider</span>
            <span>Firebase Secure Identity</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
   5. OWNER SETTINGS
------------------------------------------------------------------ */
export function HotelOwnerSettingsView() {
  return (
    <div style={{ maxWidth: "600px" }}>
      <h2 style={{ fontSize: "20px", margin: "0 0 8px 0", fontFamily: "var(--font-playfair, Georgia, serif)" }}>
        Host Settings &amp; Preferences
      </h2>
      <p style={{ fontSize: "13px", color: "#666", marginBottom: "24px" }}>
        Configure reservation notifications and property management options.
      </p>

      <div style={{ padding: "24px", background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
        <div style={{ marginBottom: "20px" }}>
          <strong style={{ display: "block", marginBottom: "4px", fontSize: "15px" }}>Instant Inquiries</strong>
          <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
            Notify me immediately via email when a traveller requests a reservation.
          </p>
        </div>

        <div style={{ borderTop: "1px solid #eee", paddingTop: "16px", marginBottom: "20px" }}>
          <strong style={{ display: "block", marginBottom: "4px", fontSize: "15px" }}>Payout Currency</strong>
          <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
            Default payout currency is locked to Indian Rupee (INR ₹).
          </p>
        </div>

        <div style={{ borderTop: "1px solid #eee", paddingTop: "16px" }}>
          <strong style={{ display: "block", marginBottom: "4px", fontSize: "15px" }}>Platform Terms</strong>
          <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
            By hosting on Ghomoo, you agree to uphold our hospitality code, guest safety guidelines, and honest rate disclosures.
          </p>
        </div>
      </div>
    </div>
  );
}
