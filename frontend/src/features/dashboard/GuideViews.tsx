"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/src/context/AuthContext";
import {
  guideService,
  type GuideApplicationRecord,
  type GuideStats,
} from "@/src/services/guide.service";
import {
  bookingService,
  type BookingRecord,
} from "@/src/services/booking.service";
import { apiFetch } from "@/src/services/api/client";
import DashboardMetric from "@/src/components/dashboard/DashboardMetric";
import EmptyState from "@/src/components/common/EmptyState";
import StarRating from "@/src/components/common/StarRating";
import ConfirmDialog from "@/src/components/common/ConfirmDialog";
import { formatPrice } from "@/src/utils/format";

interface PopulatedBooking extends Omit<BookingRecord, "travellerId" | "locationId"> {
  travellerId: { _id?: string; name?: string; profilePhotoUrl?: string } | string;
  locationId: { _id?: string; name?: string; slug?: string } | string;
  bookingReference?: string;
}

interface ReviewItem {
  _id: string;
  rating: number;
  title?: string;
  comment: string;
  userId?: { name?: string };
  createdAt: string;
}

interface GuideReviewsResponse {
  success: boolean;
  data: {
    reviews: ReviewItem[];
    summary: {
      averageRating: number;
      totalReviews: number;
    };
  };
}

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80";

// Shared hook to load the logged in guide's real profile
function useGuideProfile() {
  const { session, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<GuideApplicationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await guideService.currentApplication();
      setProfile(res.application);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to load guide profile.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (
      session?.user.role === "guide" ||
      session?.user.guideStatus === "pending" ||
      session?.user.guideStatus === "rejected"
    ) {
      const timer = window.setTimeout(() => {
        void loadProfile();
      }, 0);
      return () => window.clearTimeout(timer);
    } else {
      const timer = window.setTimeout(() => {
        setLoading(false);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [session, authLoading, loadProfile]);

  return { profile, loading, error, refreshProfile: loadProfile, session };
}

// =========================================================================
// 1. Guide Overview
// =========================================================================
export function GuideOverview() {
  const { profile, loading: profileLoading, error: profileError, session } = useGuideProfile();
  const { signOut } = useAuth();
  const [stats, setStats] = useState<GuideStats | null>(null);
  const [bookings, setBookings] = useState<PopulatedBooking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);

  const loadDashboardData = useCallback(async () => {
    setLoadingBookings(true);
    try {
      const [statsRes, bookingsRes] = await Promise.all([
        guideService.getStats().catch(() => null),
        bookingService.guideRequests().catch(() => null),
      ]);
      if (statsRes?.stats) {
        setStats(statsRes.stats);
      }
      if (bookingsRes?.data) {
        setBookings(bookingsRes.data as unknown as PopulatedBooking[]);
      }
    } finally {
      setLoadingBookings(false);
    }
  }, [session]);

  useEffect(() => {
    if (session?.user.role === "guide" && profile?.verificationStatus === "approved") {
      const timer = window.setTimeout(() => {
        void loadDashboardData();
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [session, profile, loadDashboardData]);

  if (profileLoading) {
    return (
      <div className="dashboard-view">
        <p>Loading your guide profile…</p>
      </div>
    );
  }

  if (profileError) {
    return (
      <div className="dashboard-view">
        <p className="form-error">{profileError}</p>
      </div>
    );
  }

  if (!profile || profile.verificationStatus !== "approved") {
    const isRejected = profile?.verificationStatus === "rejected";
    const submittedDate = profile?.createdAt
      ? new Date(profile.createdAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "Recently";

    return (
      <div className="dashboard-view">
        <div className="dashboard-subheading">
          <div>
            <span className="platform-eyebrow">
              {isRejected ? "Application Evaluation" : "Guide Partner Status"}
            </span>
            <h2>
              {isRejected
                ? "Guide Application Not Approved"
                : "Application Pending Admin Approval"}
            </h2>
          </div>
          <span
            className={`dashboard-status-badge ${
              isRejected ? "badge-danger" : "badge-warning"
            }`}
          >
            {isRejected ? "Not approved" : "Pending approval"}
          </span>
        </div>

        <section className="dashboard-panel" style={{ padding: "1.75rem", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h3>Welcome, {session?.user.name}</h3>
              <p style={{ color: "var(--platform-muted)", fontSize: "14px", marginTop: "4px" }}>
                {isRejected
                  ? "Your guide partner application has been reviewed by the Ghoomo platform administration."
                  : "Your guide profile is securely registered and awaiting review by the platform administration team."}
              </p>
            </div>
            <div style={{ background: "#f8f7f2", padding: "8px 14px", borderRadius: "6px", fontSize: "13px" }}>
              <strong>Submission Date:</strong> {submittedDate}
            </div>
          </div>

          {isRejected ? (
            <div
              style={{
                marginTop: "1.25rem",
                padding: "1rem 1.25rem",
                background: "#fdf2f0",
                border: "1px solid #f3c7c3",
                borderRadius: "6px",
                color: "#b8483b",
              }}
            >
              <strong>Reviewer Note:</strong>
              <p style={{ marginTop: "4px", fontSize: "14px" }}>
                {profile?.verificationNote || "Application requirements were not fully satisfied."}
              </p>
              <p style={{ fontSize: "12px", marginTop: "8px", opacity: 0.85 }}>
                Per platform security rules, applications cannot be resubmitted directly. If you have questions or updated credentials, contact support@ghoomo.com.
              </p>
            </div>
          ) : (
            <div
              style={{
                marginTop: "1.25rem",
                padding: "1rem 1.25rem",
                background: "#fff9f2",
                border: "1px solid #ffe8cc",
                borderRadius: "6px",
                color: "#995200",
                fontSize: "14px",
                lineHeight: "1.6",
              }}
            >
              <strong>What happens next?</strong>
              <p style={{ marginTop: "4px" }}>
                Our team reviews each local guide&apos;s location and background to maintain a high quality experience for travellers. Full guide functionality—including publishing paid experiences, managing bookings, receiving traveller requests, and updating availability—will unlock automatically once verified.
              </p>
            </div>
          )}
        </section>

        {profile ? (
          <section className="dashboard-panel" style={{ padding: "1.75rem", marginBottom: "1.5rem" }}>
            <h3 style={{ marginBottom: "1rem" }}>Submitted Application Details</h3>
            <div className="form-grid-two" style={{ gap: "1rem" }}>
              <div>
                <span style={{ fontSize: "12px", color: "var(--platform-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Primary Location
                </span>
                <p style={{ fontWeight: 500, marginTop: "2px" }}>
                  {profile.location || profile.city || "Not specified"}
                </p>
              </div>
              <div>
                <span style={{ fontSize: "12px", color: "var(--platform-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Contact Phone
                </span>
                <p style={{ fontWeight: 500, marginTop: "2px" }}>
                  {profile.phone || "Not specified"}
                </p>
              </div>
              <div>
                <span style={{ fontSize: "12px", color: "var(--platform-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Languages Spoken
                </span>
                <p style={{ fontWeight: 500, marginTop: "2px" }}>
                  {profile.languages?.length ? profile.languages.join(", ") : "English"}
                </p>
              </div>
              <div>
                <span style={{ fontSize: "12px", color: "var(--platform-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Experience
                </span>
                <p style={{ fontWeight: 500, marginTop: "2px" }}>
                  {profile.experienceYears ? `${profile.experienceYears} years` : "Emerging guide"}
                </p>
              </div>
            </div>
            {profile.bio ? (
              <div style={{ marginTop: "1rem", borderTop: "1px solid #f0ede4", paddingTop: "1rem" }}>
                <span style={{ fontSize: "12px", color: "var(--platform-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Guide Biography
                </span>
                <p style={{ marginTop: "4px", fontSize: "14px", lineHeight: "1.6", color: "#444" }}>
                  {profile.bio}
                </p>
              </div>
            ) : null}
          </section>
        ) : null}

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
          {!isRejected ? (
            <Link className="platform-button platform-button-primary" href="/become-a-guide">
              Edit application details <span aria-hidden="true">↗</span>
            </Link>
          ) : null}
          <Link className="platform-button platform-button-secondary" href="/guide-dashboard/profile">
            Profile details
          </Link>
          <Link className="platform-button platform-button-secondary" href="/guide-dashboard/settings">
            Account settings
          </Link>
          <button
            type="button"
            className="platform-button platform-button-secondary"
            onClick={() => void signOut()}
            style={{ marginLeft: "auto" }}
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const pendingBookings = bookings.filter((b) => b.status === "pending");
  const confirmedBookings = bookings.filter((b) => b.status === "confirmed");

  const guideFirstName = session?.user.name ? session.user.name.split(" ")[0] : "Guide";

  return (
    <div className="dashboard-view">
      <div className="dashboard-welcome">
        <div>
          <span className="platform-eyebrow">Welcome back, {guideFirstName}</span>
          <h2>Your authentic local knowledge has a home here.</h2>
          <p>
            Keep track of live requests, managed experiences, and upcoming travellers visiting{" "}
            {profile.location || profile.city || "your city"}.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link className="platform-button platform-button-primary" href="/guide-dashboard/experiences">
            Manage experiences <span aria-hidden="true">↗</span>
          </Link>
          <Link className="platform-button platform-button-secondary" href="/guide-dashboard/requests">
            Traveller requests <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>

      <div className="dashboard-metrics">
        <DashboardMetric
          label="Experiences"
          value={String(stats?.experienceCount ?? 0)}
          detail="Active in catalog"
          accent
        />
        <DashboardMetric
          label="Pending requests"
          value={String(stats?.pendingBookingsCount ?? pendingBookings.length)}
          detail="Need your response"
        />
        <DashboardMetric
          label="Average rating"
          value={stats && stats.rating > 0 ? stats.rating.toFixed(1) : "—"}
          detail={`${stats?.reviewCount ?? 0} verified reviews`}
        />
        <DashboardMetric
          label="This month"
          value={formatPrice(stats?.monthlyEarnings ?? 0)}
          detail="Confirmed booking value"
        />
      </div>

      <div className="dashboard-two-column">
        <section className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="platform-eyebrow">Stay in the loop</span>
              <h3>Booking requests</h3>
            </div>
            <Link className="platform-text-button" href="/guide-dashboard/bookings">
              Manage <span aria-hidden="true">↗</span>
            </Link>
          </div>
          {loadingBookings ? (
            <p>Loading booking requests…</p>
          ) : pendingBookings.length > 0 ? (
            pendingBookings.slice(0, 3).map((booking) => (
              <RealGuideBookingRow key={booking._id} booking={booking} />
            ))
          ) : (
            <EmptyState
              title="No new requests"
              description="When a traveller sends a booking request, it will appear here."
            />
          )}
        </section>

        <section className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="platform-eyebrow">Your schedule</span>
              <h3>Upcoming confirmed</h3>
            </div>
            <Link className="platform-text-button" href="/guide-dashboard/availability">
              Availability <span aria-hidden="true">↗</span>
            </Link>
          </div>
          {loadingBookings ? (
            <p>Loading schedule…</p>
          ) : confirmedBookings.length > 0 ? (
            confirmedBookings.slice(0, 3).map((booking) => (
              <RealGuideBookingRow key={booking._id} booking={booking} />
            ))
          ) : (
            <p className="dashboard-inline-empty">No confirmed bookings yet.</p>
          )}
        </section>
      </div>

      <section className="dashboard-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="platform-eyebrow">Your public presence</span>
            <h3>Profile preview</h3>
          </div>
          <Link className="platform-text-button" href="/guide-dashboard/profile">
            Edit profile <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className="guide-dashboard-profile-preview">
          <Image
            src={session?.user.profilePhotoUrl || DEFAULT_AVATAR}
            alt={session?.user.name || "Guide"}
            width={76}
            height={76}
            style={{ borderRadius: "50%", objectFit: "cover" }}
          />
          <div>
            <h3>{session?.user.name}</h3>
            <p>{profile.bio ? profile.bio.slice(0, 150) + "…" : "Local guide on Ghoomo."}</p>
            <StarRating rating={stats?.rating ?? 5} reviewCount={stats?.reviewCount ?? 0} />
          </div>
          <span className="verification-badge">
            <span aria-hidden="true">✓</span> Verified Guide
          </span>
        </div>
      </section>
    </div>
  );
}

// Booking Row subcomponent
function RealGuideBookingRow({ booking }: { booking: PopulatedBooking }) {
  const dateObj = new Date(booking.startTime);
  const day = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString("en-IN", { day: "2-digit" })
    : "--";
  const month = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString("en-IN", { month: "short" })
    : "--";

  const travellerName =
    typeof booking.travellerId === "object" && booking.travellerId?.name
      ? booking.travellerId.name
      : "Traveller";

  const locationName =
    typeof booking.locationId === "object" && booking.locationId?.name
      ? booking.locationId.name
      : "Tour";

  return (
    <article className="guide-booking-row">
      <div className="guide-booking-date">
        <strong>{day}</strong>
        <span>{month}</span>
      </div>
      <div>
        <span className="platform-eyebrow">
          {booking.bookingReference || "Booking"} ·{" "}
          {booking.status === "pending"
            ? "Needs response"
            : booking.status === "confirmed"
              ? "Confirmed"
              : booking.status}
        </span>
        <h3>{locationName} with {travellerName}</h3>
        <p>
          {booking.participants} traveller{booking.participants === 1 ? "" : "s"} ·{" "}
          {booking.rateType} · {formatPrice(booking.totalPrice)}
        </p>
      </div>
    </article>
  );
}

// =========================================================================
// 2. Guide Bookings View
// =========================================================================
export function GuideBookingsView() {
  const { session, loading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<PopulatedBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await bookingService.guideRequests(undefined, 1, 50);
      setBookings(res.data as unknown as PopulatedBooking[]);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to load booking requests.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (session?.user.role === "guide") {
      const timer = window.setTimeout(() => {
        void fetchBookings();
      }, 0);
      return () => window.clearTimeout(timer);
    } else {
      const timer = window.setTimeout(() => {
        setLoading(false);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [authLoading, session, fetchBookings]);

  const handleRespond = async (id: string, decision: "accepted" | "declined") => {
    setProcessingId(id);
    setActionError(null);
    try {
      await bookingService.respond(id, decision);
      await fetchBookings();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : `Failed to ${decision} booking.`,
      );
    } finally {
      setProcessingId(null);
      setConfirmId(null);
    }
  };

  const handleComplete = async (id: string) => {
    setProcessingId(id);
    setActionError(null);
    try {
      await bookingService.complete(id);
      await fetchBookings();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to complete booking.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="dashboard-view">
      <div className="dashboard-subheading">
        <div>
          <span className="platform-eyebrow">Welcome people well</span>
          <h2>Manage bookings</h2>
        </div>
      </div>

      {actionError ? (
        <div className="form-error" role="alert" style={{ marginBottom: "1rem" }}>
          {actionError}
        </div>
      ) : null}

      {authLoading ? (
        <div className="dashboard-panel" style={{ textAlign: "center", padding: "2rem" }}>
          <p>Verifying authentication…</p>
        </div>
      ) : !session ? (
        <div className="dashboard-panel" style={{ textAlign: "center", padding: "2.5rem 1.5rem" }}>
          <h3>Sign in required</h3>
          <p style={{ color: "#666", margin: "0.5rem 0 1.5rem" }}>
            Please sign in to view and manage your guide booking requests.
          </p>
          <Link href="/login" className="platform-button platform-button-primary">
            Sign in as guide
          </Link>
        </div>
      ) : session.user.role !== "guide" ? (
        <div className="dashboard-panel" style={{ textAlign: "center", padding: "2.5rem 1.5rem" }}>
          <h3>Approved guide access required</h3>
          <p style={{ color: "#666", margin: "0.5rem 0 1.5rem" }}>
            This section is exclusively available to verified local guides.
          </p>
          <Link href="/become-a-guide" className="platform-button platform-button-secondary">
            Check application status
          </Link>
        </div>
      ) : loading ? (
        <div className="dashboard-panel" style={{ textAlign: "center", padding: "2rem" }}>
          <p>Loading real booking requests…</p>
        </div>
      ) : error ? (
        <div className="dashboard-panel" style={{ textAlign: "center", padding: "2rem" }}>
          <p>{error}</p>
          <button
            className="platform-button platform-button-secondary"
            type="button"
            onClick={() => void fetchBookings()}
            style={{ marginTop: "1rem" }}
          >
            Retry
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No booking requests yet"
          description="Your future requests and confirmed bookings will appear here."
        />
      ) : (
        <div className="guide-booking-manager">
          {bookings.map((booking) => {
            const isProcessing = processingId === booking._id;
            const now = new Date();
            const hasEnded = new Date(booking.endTime) <= now;

            return (
              <article
                className="dashboard-panel guide-booking-manager-row"
                key={booking._id}
              >
                <RealGuideBookingRow booking={booking} />

                {booking.specialRequests ? (
                  <p style={{ fontSize: "0.85rem", color: "#666", margin: "0.5rem 0" }}>
                    <strong>Special request:</strong> {booking.specialRequests}
                  </p>
                ) : null}

                <div className="guide-booking-request-actions">
                  {booking.status === "pending" ? (
                    <>
                      <button
                        className="platform-button platform-button-primary"
                        type="button"
                        disabled={isProcessing}
                        onClick={() => void handleRespond(booking._id, "accepted")}
                      >
                        {isProcessing ? "Processing…" : "Accept request"}
                      </button>
                      <button
                        className="platform-button platform-button-secondary"
                        type="button"
                        disabled={isProcessing}
                        onClick={() => setConfirmId(booking._id)}
                      >
                        Decline
                      </button>
                    </>
                  ) : booking.status === "confirmed" ? (
                    <>
                      <span className="booking-status-pill booking-status-confirmed">
                        Confirmed
                      </span>
                      {hasEnded ? (
                        <button
                          className="platform-button platform-button-secondary"
                          type="button"
                          disabled={isProcessing}
                          onClick={() => void handleComplete(booking._id)}
                          style={{ marginLeft: "0.5rem" }}
                        >
                          Mark Completed
                        </button>
                      ) : null}
                    </>
                  ) : (
                    <span className={`booking-status-pill booking-status-${booking.status}`}>
                      {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {confirmId ? (
        <ConfirmDialog
          title="Decline this request?"
          description="The traveller will be notified that you are unavailable for this slot."
          confirmLabel="Decline request"
          destructive
          onConfirm={() => void handleRespond(confirmId, "declined")}
          onCancel={() => setConfirmId(null)}
        />
      ) : null}
    </div>
  );
}

// =========================================================================
// 3. Guide Availability View
// =========================================================================
export function GuideAvailabilityView() {
  const { profile, loading, error, refreshProfile } = useGuideProfile();
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const toggleAvailability = async () => {
    if (!profile) return;
    setUpdating(true);
    setActionError(null);
    try {
      await guideService.updateAvailability(!profile.isAvailable);
      await refreshProfile();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update availability status.",
      );
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-view">
        <p>Loading availability settings…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-view">
        <p className="form-error">{error}</p>
      </div>
    );
  }

  const isAvailable = profile?.isAvailable ?? true;

  return (
    <div className="dashboard-view">
      <div className="dashboard-subheading">
        <div>
          <span className="platform-eyebrow">Make room for good plans</span>
          <h2>Availability</h2>
        </div>
      </div>

      {actionError ? (
        <div className="form-error" role="alert" style={{ marginBottom: "1rem" }}>
          {actionError}
        </div>
      ) : null}

      <section className="dashboard-panel settings-panel">
        <div className="settings-row">
          <div>
            <strong>Accepting New Booking Requests</strong>
            <p>
              {isAvailable
                ? "You are currently marked Available. Travellers can send booking requests."
                : "You are currently Unavailable. Travellers cannot request bookings."}
            </p>
          </div>
          <button
            className={`settings-toggle ${isAvailable ? "settings-toggle-on" : ""}`}
            type="button"
            role="switch"
            aria-checked={isAvailable}
            disabled={updating}
            onClick={() => void toggleAvailability()}
          >
            <span />
          </button>
        </div>

        <div className="settings-row settings-row-note">
          <div>
            <strong>Availability Rule</strong>
            <p>
              When marked Available, bookings that do not conflict with your existing confirmed schedule can be accepted.
            </p>
          </div>
          <span className="verification-badge">
            <span aria-hidden="true">{isAvailable ? "●" : "○"}</span>{" "}
            {isAvailable ? "Live & Accepting" : "Paused"}
          </span>
        </div>
      </section>
    </div>
  );
}

// =========================================================================
// 4. Guide Reviews View
// =========================================================================
export function GuideReviewsView() {
  const { session } = useAuth();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [averageRating, setAverageRating] = useState<number>(0);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    if (!session?.user.id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<GuideReviewsResponse>(`/reviews/guide/${session.user.id}`);
      if (res?.data) {
        setReviews(res.data.reviews || []);
        setAverageRating(res.data.summary?.averageRating || 0);
        setTotalReviews(res.data.summary?.totalReviews || 0);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to load reviews.",
      );
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (session?.user.id) {
      const timer = window.setTimeout(() => {
        void fetchReviews();
      }, 0);
      return () => window.clearTimeout(timer);
    } else {
      const timer = window.setTimeout(() => {
        setLoading(false);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [session, fetchReviews]);

  return (
    <div className="dashboard-view">
      <div className="dashboard-subheading">
        <div>
          <span className="platform-eyebrow">What travellers remember</span>
          <h2>Reviews and ratings</h2>
        </div>
        <StarRating rating={averageRating > 0 ? averageRating : 5} reviewCount={totalReviews} />
      </div>

      <div className="dashboard-metrics">
        <DashboardMetric
          label="Average rating"
          value={averageRating > 0 ? averageRating.toFixed(1) : "—"}
          detail="Across completed tours"
          accent
        />
        <DashboardMetric
          label="Total reviews"
          value={String(totalReviews)}
          detail="Verified feedback"
        />
        <DashboardMetric
          label="Review rate"
          value={totalReviews > 0 ? "100%" : "—"}
          detail="From completed bookings"
        />
      </div>

      <section className="dashboard-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="platform-eyebrow">Traveller feedback</span>
            <h3>Review history</h3>
          </div>
        </div>

        {loading ? (
          <p>Loading verified reviews…</p>
        ) : error ? (
          <p className="form-error">{error}</p>
        ) : reviews.length > 0 ? (
          <div className="guide-dashboard-review-list">
            {reviews.map((review) => (
              <article key={review._id}>
                <div>
                  <strong>{review.userId?.name || "Traveller"}</strong>
                  <StarRating rating={review.rating} />
                </div>
                {review.title ? <h4>{review.title}</h4> : null}
                <p>{review.comment}</p>
                <small>{new Date(review.createdAt).toLocaleDateString()}</small>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No reviews yet"
            description="Reviews from travellers after completed bookings will appear here."
          />
        )}
      </section>
    </div>
  );
}

// =========================================================================
// 5. Guide Profile Settings View
// =========================================================================
export function GuideProfileSettingsView() {
  const { profile, loading, error, refreshProfile, session } = useGuideProfile();
  const [bio, setBio] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [languages, setLanguages] = useState("");
  const [expertise, setExpertise] = useState("");
  const [experienceYears, setExperienceYears] = useState("0");
  const [hourlyRate, setHourlyRate] = useState("0");

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Sync profile data when loaded
  useEffect(() => {
    if (profile) {
      const timer = window.setTimeout(() => {
        setBio(profile.bio || "");
        setPhone(profile.phone || "");
        setLocation(profile.location || "");
        setCity(profile.city || "");
        setState(profile.state || "");
        setLanguages(profile.languages ? profile.languages.join(", ") : "");
        setExpertise(
          profile.specializations
            ? profile.specializations.join(", ")
            : "",
        );
        setExperienceYears(String(profile.experienceYears ?? 0));
        setHourlyRate(String(profile.hourlyRate ?? 0));
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [profile]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setFormError(null);

    const langList = languages
      .split(",")
      .map((l) => l.trim())
      .filter(Boolean);

    const expList = expertise
      .split(",")
      .map((e) => e.trim())
      .filter(Boolean);

    try {
      await guideService.updateProfile({
        bio: bio.trim(),
        phone: phone.trim(),
        location: location.trim(),
        city: city.trim(),
        state: state.trim(),
        languages: langList.length > 0 ? langList : ["English"],
        specializations: expList,
        experienceYears: Number(experienceYears) || 0,
        hourlyRate: Number(hourlyRate) || 0,
      });

      setSaved(true);
      await refreshProfile();
      window.setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : "Failed to update profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-view">
        <p>Loading profile settings…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-view">
        <p className="form-error">{error}</p>
      </div>
    );
  }

  return (
    <div className="dashboard-view">
      <div className="dashboard-subheading">
        <div>
          <span className="platform-eyebrow">Your public story</span>
          <h2>Profile settings</h2>
        </div>
      </div>

      {formError ? (
        <div className="form-error" role="alert" style={{ marginBottom: "1rem" }}>
          {formError}
        </div>
      ) : null}

      <form className="dashboard-panel profile-form" onSubmit={handleSubmit}>
        <div className="profile-form-header">
          <Image
            src={session?.user.profilePhotoUrl || DEFAULT_AVATAR}
            alt={session?.user.name || "Guide"}
            width={76}
            height={76}
            style={{ borderRadius: "50%", objectFit: "cover" }}
          />
          <div>
            <h3>{session?.user.name}</h3>
            <p>
              {city ? `${city}, ` : ""}
              {state || "India"}
            </p>
            <span className="verification-badge">
              <span aria-hidden="true">✓</span> Verified Guide
            </span>
          </div>
        </div>

        <label className="platform-field-label" htmlFor="guide-profile-bio">
          Biography
          <textarea
            id="guide-profile-bio"
            rows={5}
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            disabled={saving}
            maxLength={1000}
            required
          />
        </label>

        <div className="form-grid-two">
          <label className="platform-field-label" htmlFor="guide-profile-phone">
            Phone
            <input
              id="guide-profile-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              disabled={saving}
              maxLength={30}
            />
          </label>
          <label className="platform-field-label" htmlFor="guide-profile-location">
            Location / Region
            <input
              id="guide-profile-location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              disabled={saving}
              maxLength={200}
            />
          </label>
        </div>

        <div className="form-grid-two">
          <label className="platform-field-label" htmlFor="guide-profile-city">
            City
            <input
              id="guide-profile-city"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              disabled={saving}
              maxLength={100}
            />
          </label>
          <label className="platform-field-label" htmlFor="guide-profile-state">
            State
            <input
              id="guide-profile-state"
              value={state}
              onChange={(event) => setState(event.target.value)}
              disabled={saving}
              maxLength={100}
            />
          </label>
        </div>

        <div className="form-grid-two">
          <label className="platform-field-label" htmlFor="guide-profile-languages">
            Languages
            <small>Separate with commas</small>
            <input
              id="guide-profile-languages"
              value={languages}
              onChange={(event) => setLanguages(event.target.value)}
              disabled={saving}
              required
            />
          </label>
          <label className="platform-field-label" htmlFor="guide-profile-expertise">
            Expertise / Specializations
            <small>Separate with commas</small>
            <input
              id="guide-profile-expertise"
              value={expertise}
              onChange={(event) => setExpertise(event.target.value)}
              disabled={saving}
            />
          </label>
        </div>

        <div className="form-grid-two">
          <label className="platform-field-label" htmlFor="guide-profile-exp">
            Years of Experience
            <input
              id="guide-profile-exp"
              type="number"
              min="0"
              max="80"
              value={experienceYears}
              onChange={(event) => setExperienceYears(event.target.value)}
              disabled={saving}
            />
          </label>
          <label className="platform-field-label" htmlFor="guide-profile-rate">
            Hourly Rate (₹)
            <input
              id="guide-profile-rate"
              type="number"
              min="0"
              max="1000000"
              value={hourlyRate}
              onChange={(event) => setHourlyRate(event.target.value)}
              disabled={saving}
            />
          </label>
        </div>

        <div className="dashboard-form-actions">
          <button
            className="platform-button platform-button-primary"
            type="submit"
            disabled={saving}
          >
            {saving ? "Saving…" : "Save profile"}{" "}
            <span aria-hidden="true">↗</span>
          </button>
          {saved ? <span className="form-success">Saved to MongoDB.</span> : null}
        </div>
      </form>
    </div>
  );
}

// =========================================================================
// 6. Guide Settings View
// =========================================================================
export function GuideSettingsView() {
  const { profile, refreshProfile, session } = useGuideProfile();
  const [updating, setUpdating] = useState(false);

  const toggleAvailability = async () => {
    if (!profile) return;
    setUpdating(true);
    try {
      await guideService.updateAvailability(!profile.isAvailable);
      await refreshProfile();
    } finally {
      setUpdating(false);
    }
  };

  const isAvailable = profile?.isAvailable ?? true;

  return (
    <div className="dashboard-view">
      <div className="dashboard-subheading">
        <div>
          <span className="platform-eyebrow">Run your guide space</span>
          <h2>Account settings</h2>
        </div>
      </div>

      <section className="dashboard-panel settings-panel">
        <div className="settings-row">
          <div>
            <strong>Email & Identity</strong>
            <p>Signed in as {session?.user.email} (verified via Firebase Auth).</p>
          </div>
          <span className="verification-badge">
            <span aria-hidden="true">✓</span> Active
          </span>
        </div>

        <div className="settings-row">
          <div>
            <strong>Public Availability</strong>
            <p>Allow travellers to discover and book your services.</p>
          </div>
          <button
            className={`settings-toggle ${isAvailable ? "settings-toggle-on" : ""}`}
            type="button"
            role="switch"
            aria-checked={isAvailable}
            disabled={updating}
            onClick={() => void toggleAvailability()}
          >
            <span />
          </button>
        </div>

        <div className="settings-row settings-row-note">
          <div>
            <strong>Verification Status</strong>
            <p>
              Your guide profile is verified in MongoDB by an administrator.
            </p>
          </div>
          <span className="verification-badge">
            <span aria-hidden="true">✓</span>{" "}
            {profile?.verificationStatus === "approved" ? "Approved" : "Pending"}
          </span>
        </div>
      </section>
    </div>
  );
}
