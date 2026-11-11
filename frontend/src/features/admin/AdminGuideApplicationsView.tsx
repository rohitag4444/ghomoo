"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/src/context/AuthContext";
import {
  adminService,
  type AdminPendingGuideApplication,
} from "@/src/services/admin.service";
import { ApiError } from "@/src/services/api/client";

export default function AdminGuideApplicationsView() {
  const { session, loading: authLoading } = useAuth();
  const [applications, setApplications] = useState<AdminPendingGuideApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [noteErrors, setNoteErrors] = useState<Record<string, string>>({});
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({});
  const [notification, setNotification] = useState<string | null>(null);
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");

  const fetchApplications = useCallback(async (activeFilter: "pending" | "approved" | "rejected" | "all" = filter) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getApplications(activeFilter);
      setApplications(res.applications || []);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Failed to load applications.");
      }
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    if (authLoading) return;
    if (session?.user.role === "admin") {
      const timer = window.setTimeout(() => {
        void fetchApplications(filter);
      }, 0);
      return () => window.clearTimeout(timer);
    } else {
      const timer = window.setTimeout(() => {
        setLoading(false);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [session, authLoading, filter, fetchApplications]);

  // Authorization guards
  if (authLoading || (session?.user.role === "admin" && loading && applications.length === 0 && !error)) {
    return (
      <main className="platform-container dashboard-access" aria-live="polite">
        <span className="platform-eyebrow">Administrative Workspace</span>
        <h1>Loading guide applications…</h1>
        <p>Verifying admin permissions and retrieving pending records.</p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="platform-container dashboard-access" aria-live="polite">
        <span className="platform-eyebrow">Authentication Required</span>
        <h1>Sign in with an admin account.</h1>
        <p>The guide application review portal requires administrative credentials.</p>
        <Link className="platform-button platform-button-primary" href="/login">
          Sign in <span aria-hidden="true">↗</span>
        </Link>
      </main>
    );
  }

  if (session.user.role !== "admin") {
    return (
      <main className="platform-container dashboard-access" aria-live="polite">
        <span className="platform-eyebrow">Access Denied</span>
        <h1>Administrative access required.</h1>
        <p>
          Your account ({session.user.email}) is registered as a {session.user.role}. Only verified administrators may review guide applications.
        </p>
        <Link
          className="platform-button platform-button-secondary"
          href={session.user.role === "guide" ? "/guide-dashboard" : "/dashboard"}
        >
          Go to my dashboard <span aria-hidden="true">↗</span>
        </Link>
      </main>
    );
  }

  const handleDecision = async (
    application: AdminPendingGuideApplication,
    decision: "approved" | "rejected"
  ) => {
    const id = application._id;
    const note = (reviewNotes[id] || "").trim();

    // Validation for rejection: backend requires a non-empty reason
    if (decision === "rejected" && note.length === 0) {
      setNoteErrors((prev) => ({
        ...prev,
        [id]: "A rejection reason is required so the applicant understands the decision.",
      }));
      return;
    }

    if (note.length > 500) {
      setNoteErrors((prev) => ({
        ...prev,
        [id]: "Review note cannot exceed 500 characters.",
      }));
      return;
    }

    setNoteErrors((prev) => ({ ...prev, [id]: "" }));
    setActionErrors((prev) => ({ ...prev, [id]: "" }));
    setActionLoadingId(id);

    try {
      await adminService.reviewApplication(id, {
        decision,
        note: note.length > 0 ? note : undefined,
      });

      // Remove the reviewed application from the pending list
      setApplications((prev) => prev.filter((app) => app._id !== id));
      const applicantName =
        typeof application.userId === "object" && application.userId?.name
          ? application.userId.name
          : "Applicant";

      setNotification(
        decision === "approved"
          ? `Application for ${applicantName} was approved. Their account is now granted the Guide role.`
          : `Application for ${applicantName} was rejected.`
      );

      if (expandedId === id) setExpandedId(null);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Review request failed.";
      setActionErrors((prev) => ({ ...prev, [id]: message }));
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <main className="platform-container dashboard-page">
      <div className="dashboard-heading">
        <div>
          <span className="platform-eyebrow">Platform Administration</span>
          <h1>Guide Application Review</h1>
          <p>
            Verify applicant credentials and local expertise. Approvals promote the user to Guide and log an audit record.
          </p>
        </div>
        <div className="dashboard-heading-actions">
          <button
            className="platform-button platform-button-secondary"
            type="button"
            onClick={() => void fetchApplications()}
            disabled={loading}
          >
            {loading ? "Refreshing…" : "Refresh list"} <span aria-hidden="true">↻</span>
          </button>
        </div>
      </div>

      {/* Admin Navigation switcher */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "24px" }}>
        <Link
          href="/admin/guide-applications"
          className="platform-button platform-button-primary"
          style={{ padding: "8px 16px", fontSize: "13px" }}
        >
          Guide Applications
        </Link>
        <Link
          href="/admin/properties"
          className="platform-button platform-button-secondary"
          style={{ padding: "8px 16px", fontSize: "13px" }}
        >
          Hotel &amp; Property Listings
        </Link>
      </div>

      {notification ? (
        <div
          style={{
            padding: "14px 18px",
            marginBottom: "24px",
            background: "#f2faf4",
            border: "1px solid #cfe3d4",
            color: "#275e46",
            borderRadius: "4px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
          role="status"
        >
          <span>✓ {notification}</span>
          <button
            type="button"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#275e46",
              fontWeight: "bold",
              fontSize: "14px",
            }}
            onClick={() => setNotification(null)}
          >
            ✕
          </button>
        </div>
      ) : null}

      <div className="dashboard-metrics" style={{ marginBottom: "28px" }}>
        <div className="dashboard-metric dashboard-metric-accent">
          <span>Pending review</span>
          <strong>{applications.length}</strong>
          <small>Applications awaiting evaluation</small>
        </div>
        <div className="dashboard-metric">
          <span>Review policy</span>
          <strong>Audit logged</strong>
          <small>Decisions are tied to your admin account</small>
        </div>
        <div className="dashboard-metric">
          <span>Role updates</span>
          <strong>Automatic</strong>
          <small>Approvals assign guide privileges in MongoDB</small>
        </div>
      </div>

      <div className="dashboard-tabs" role="tablist" style={{ marginBottom: "24px" }}>
        {(["pending", "approved", "rejected", "all"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            className={filter === tab ? "dashboard-tab-active" : ""}
            onClick={() => setFilter(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {error ? (
        <div
          style={{
            padding: "20px",
            background: "#fdf2f0",
            border: "1px solid #f3c7c3",
            color: "#b8483b",
            borderRadius: "4px",
            marginBottom: "24px",
          }}
          role="alert"
        >
          <strong style={{ display: "block", marginBottom: "6px" }}>
            Failed to load applications
          </strong>
          <p style={{ margin: "0 0 14px", fontSize: "14px" }}>{error}</p>
          <button
            className="platform-button platform-button-secondary"
            type="button"
            onClick={() => void fetchApplications()}
          >
            Retry <span aria-hidden="true">↻</span>
          </button>
        </div>
      ) : null}

      {!loading && applications.length === 0 && !error ? (
        <div className="dashboard-panel" style={{ padding: "48px 24px", textAlign: "center" }}>
          <span className="platform-eyebrow">Inbox clear</span>
          <h2 style={{ fontFamily: "Playfair Display, Georgia, serif", fontSize: "28px", margin: "10px 0" }}>
            No pending guide applications.
          </h2>
          <p style={{ color: "var(--platform-muted)", maxWidth: "460px", margin: "0 auto 20px", fontSize: "14px" }}>
            All submitted guide applications have been reviewed. When travellers submit new applications, they will appear here.
          </p>
          <button
            className="platform-button platform-button-secondary"
            type="button"
            onClick={() => void fetchApplications()}
          >
            Check for new submissions <span aria-hidden="true">↻</span>
          </button>
        </div>
      ) : null}

      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {applications.map((app) => {
          const applicantName =
            typeof app.userId === "object" && app.userId?.name
              ? app.userId.name
              : "Applicant";
          const applicantEmail =
            typeof app.userId === "object" && app.userId?.email
              ? app.userId.email
              : "Email not provided";
          const isExpanded = expandedId === app._id;
          const isBusy = actionLoadingId === app._id;
          const noteErr = noteErrors[app._id];
          const actionErr = actionErrors[app._id];
          const submissionDate = app.createdAt
            ? new Date(app.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })
            : "Recently";

          const locationText =
            app.location ||
            (app.city && app.state
              ? `${app.city}, ${app.state}`
              : app.city || app.state || "Not specified");

          return (
            <article
              key={app._id}
              className="dashboard-panel"
              style={{
                border: "1px solid var(--platform-line)",
                padding: "26px 28px",
                background: "var(--platform-card)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "16px",
                  flexWrap: "wrap",
                  borderBottom: "1px solid var(--platform-line)",
                  paddingBottom: "18px",
                  marginBottom: "18px",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
                    <h3 style={{ margin: 0, fontSize: "20px", color: "var(--platform-forest)" }}>
                      {applicantName}
                    </h3>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        padding: "3px 8px",
                        borderRadius: "3px",
                        background: "#fff8f0",
                        color: "#d97706",
                        border: "1px solid #fbd38d",
                      }}
                    >
                      Pending Review
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--platform-muted)" }}>
                    {applicantEmail} · Submitted on {submissionDate}
                  </p>
                </div>

                <button
                  type="button"
                  className="platform-button platform-button-secondary"
                  style={{ padding: "8px 14px", fontSize: "12px" }}
                  onClick={() => setExpandedId(isExpanded ? null : app._id)}
                >
                  {isExpanded ? "Collapse details ▲" : "View full details ▼"}
                </button>
              </div>

              {/* Summary overview grid */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                  gap: "16px",
                  marginBottom: "18px",
                  background: "#fbfaf7",
                  padding: "16px",
                  borderRadius: "4px",
                }}
              >
                <div>
                  <small style={{ display: "block", color: "var(--platform-muted)", fontSize: "11px" }}>
                    Location
                  </small>
                  <strong style={{ fontSize: "13px", color: "var(--platform-forest)" }}>
                    {locationText}
                  </strong>
                </div>
                <div>
                  <small style={{ display: "block", color: "var(--platform-muted)", fontSize: "11px" }}>
                    Phone number
                  </small>
                  <strong style={{ fontSize: "13px", color: "var(--platform-forest)" }}>
                    {app.phone || "Not provided"}
                  </strong>
                </div>
                <div>
                  <small style={{ display: "block", color: "var(--platform-muted)", fontSize: "11px" }}>
                    Experience
                  </small>
                  <strong style={{ fontSize: "13px", color: "var(--platform-forest)" }}>
                    {app.experienceYears ?? 0} {app.experienceYears === 1 ? "year" : "years"}
                  </strong>
                </div>
                <div>
                  <small style={{ display: "block", color: "var(--platform-muted)", fontSize: "11px" }}>
                    Languages ({app.languages?.length || 0})
                  </small>
                  <strong style={{ fontSize: "13px", color: "var(--platform-forest)" }}>
                    {app.languages?.join(", ") || "None listed"}
                  </strong>
                </div>
              </div>

              {/* Specializations tags */}
              {app.specializations && app.specializations.length > 0 ? (
                <div style={{ marginBottom: "18px" }}>
                  <small style={{ display: "block", color: "var(--platform-muted)", fontSize: "11px", marginBottom: "6px" }}>
                    Areas of Expertise
                  </small>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {app.specializations.map((spec, idx) => (
                      <span
                        key={idx}
                        style={{
                          background: "#f1eee7",
                          color: "var(--platform-forest)",
                          padding: "3px 9px",
                          borderRadius: "12px",
                          fontSize: "12px",
                        }}
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Short Bio */}
              <div style={{ marginBottom: "18px" }}>
                <small style={{ display: "block", color: "var(--platform-muted)", fontSize: "11px", marginBottom: "4px" }}>
                  Biography
                </small>
                <p
                  style={{
                    margin: 0,
                    fontSize: "14px",
                    lineHeight: "1.6",
                    color: "var(--platform-forest)",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {isExpanded || (app.bio && app.bio.length <= 180)
                    ? app.bio
                    : `${app.bio?.slice(0, 180)}…`}
                </p>
              </div>

              {/* Detailed view: Supporting info & Extra Details */}
              {isExpanded ? (
                <div
                  style={{
                    borderTop: "1px dashed var(--platform-line)",
                    paddingTop: "16px",
                    marginTop: "16px",
                  }}
                >
                  <div style={{ marginBottom: "16px" }}>
                    <small style={{ display: "block", color: "var(--platform-muted)", fontSize: "11px", marginBottom: "4px" }}>
                      Supporting Information / Certifications
                    </small>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "13px",
                        lineHeight: "1.6",
                        color: "var(--platform-forest)",
                        background: "#fff",
                        padding: "12px",
                        border: "1px solid var(--platform-line)",
                        borderRadius: "4px",
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {app.supportingInformation || "No additional supporting links or certifications provided."}
                    </p>
                  </div>
                </div>
              ) : null}

              {/* Review Decision Controls */}
              <div
                style={{
                  borderTop: "1px solid var(--platform-line)",
                  paddingTop: "18px",
                  marginTop: "18px",
                }}
              >
                <label
                  className="platform-field-label"
                  htmlFor={`review-note-${app._id}`}
                  style={{ display: "block", marginBottom: "12px" }}
                >
                  Review note / feedback
                  <small style={{ display: "block", color: "var(--platform-muted)" }}>
                    Optional for approval; required reason if rejecting (max 500 characters).
                  </small>
                  <textarea
                    id={`review-note-${app._id}`}
                    rows={2}
                    maxLength={500}
                    value={reviewNotes[app._id] || ""}
                    placeholder="e.g. Verified regional license and expertise, or details of why application was declined..."
                    onChange={(e) => {
                      const val = e.target.value;
                      setReviewNotes((prev) => ({ ...prev, [app._id]: val }));
                      if (noteErrors[app._id]) {
                        setNoteErrors((prev) => ({ ...prev, [app._id]: "" }));
                      }
                    }}
                    disabled={isBusy}
                    style={{ marginTop: "6px" }}
                  />
                  {noteErr ? <span className="field-error">{noteErr}</span> : null}
                  {actionErr ? <span className="field-error">{actionErr}</span> : null}
                </label>

                <div
                  style={{
                    display: "flex",
                    gap: "12px",
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    className="platform-button platform-button-primary"
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDecision(app, "approved")}
                  >
                    {isBusy ? "Processing…" : "Approve application"} <span aria-hidden="true">✓</span>
                  </button>

                  <button
                    className="platform-button"
                    type="button"
                    disabled={isBusy}
                    style={{
                      background: "#fff",
                      border: "1px solid #e53e3e",
                      color: "#c53030",
                    }}
                    onClick={() => void handleDecision(app, "rejected")}
                  >
                    {isBusy ? "Processing…" : "Reject application"} <span aria-hidden="true">✕</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
