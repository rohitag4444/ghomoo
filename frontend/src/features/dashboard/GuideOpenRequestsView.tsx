"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useAuth } from "@/src/context/AuthContext";
import {
  guideRequestService,
  type GuideRequestItem,
} from "@/src/services/guideRequest.service";
import EmptyState from "@/src/components/common/EmptyState";
import { ApiError } from "@/src/services/api/client";

export default function GuideOpenRequestsView() {
  const { session, loading: authLoading } = useAuth();
  const [requests, setRequests] = useState<GuideRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [, startTransition] = useTransition();

  const loadOpenRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await guideRequestService.getOpenRequests();
      setRequests(res.data || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load traveller requests.");
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (authLoading) return;
    if (session?.user.role === "guide") {
      startTransition(() => {
        void loadOpenRequests();
      });
    } else {
      const timer = window.setTimeout(() => setLoading(false), 0);
      return () => window.clearTimeout(timer);
    }
  }, [authLoading, session, loadOpenRequests]);

  const handleRespond = async (id: string, decision: "accepted" | "declined") => {
    setActionLoadingId(id);
    setActionMessage(null);
    try {
      await guideRequestService.respond(id, decision);
      if (decision === "accepted") {
        setActionMessage({
          type: "success",
          text: "You have accepted this guide request! You can now coordinate with the traveller.",
        });
        // Remove from open feed or update
        setRequests((prev) => prev.filter((r) => r._id !== id));
      } else {
        setActionMessage({
          type: "success",
          text: "Request declined and hidden from your feed.",
        });
        setRequests((prev) => prev.filter((r) => r._id !== id));
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setActionMessage({
          type: "error",
          text: "This request was just accepted by another guide.",
        });
        setRequests((prev) => prev.filter((r) => r._id !== id));
      } else {
        setActionMessage({
          type: "error",
          text: err instanceof ApiError ? err.message : "Failed to respond to request.",
        });
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="dashboard-panel" style={{ padding: "40px", textAlign: "center" }}>
        <p>Verifying authentication…</p>
      </div>
    );
  }

  if (session?.user.role !== "guide") {
    return (
      <div className="dashboard-panel" style={{ padding: "40px", textAlign: "center" }}>
        <h3>Guide Access Required</h3>
        <p>Only verified, approved guides can review and accept traveller requests.</p>
      </div>
    );
  }

  return (
    <div className="dashboard-view">
      <div className="dashboard-subheading">
        <div>
          <span className="platform-eyebrow">Direct Opportunities</span>
          <h2>Open traveller requests</h2>
          <p>
            Travellers looking for local guides to lead customized journeys. The first approved guide to accept is assigned.
          </p>
        </div>
        <button
          className="platform-button platform-button-secondary"
          type="button"
          onClick={() => void loadOpenRequests()}
          disabled={loading}
        >
          {loading ? "Refreshing…" : "Refresh feed"} <span aria-hidden="true">↻</span>
        </button>
      </div>

      {actionMessage ? (
        <div
          style={{
            padding: "14px 18px",
            marginBottom: "24px",
            background: actionMessage.type === "success" ? "#f2faf4" : "#fdf2f0",
            border: `1px solid ${actionMessage.type === "success" ? "#cfe3d4" : "#f3c7c3"}`,
            color: actionMessage.type === "success" ? "#275e46" : "#b8483b",
            borderRadius: "4px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
          role="status"
        >
          <span>{actionMessage.type === "success" ? "✓" : "⚠"} {actionMessage.text}</span>
          <button
            type="button"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              fontWeight: "bold",
              color: "inherit",
            }}
            onClick={() => setActionMessage(null)}
          >
            ✕
          </button>
        </div>
      ) : null}

      {loading ? (
        <div style={{ padding: "40px", textAlign: "center", color: "#666" }}>
          Checking for traveller requests…
        </div>
      ) : error ? (
        <div
          style={{
            padding: "20px",
            background: "#fdf2f0",
            border: "1px solid #f3c7c3",
            color: "#b8483b",
            borderRadius: "4px",
          }}
          role="alert"
        >
          {error}
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          title="No open traveller requests"
          description="When travellers post custom requests in your region, they will appear here for you to accept."
        />
      ) : (
        <div style={{ display: "grid", gap: "20px" }}>
          {requests.map((req) => {
            const dateStr = new Date(req.preferredDate).toLocaleDateString("en-IN", {
              weekday: "short",
              day: "2-digit",
              month: "short",
              year: "numeric",
            });
            const traveller = typeof req.travellerId === "object" ? req.travellerId : null;
            const isProcessing = actionLoadingId === req._id;

            return (
              <div
                key={req._id}
                className="dashboard-panel"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                  padding: "24px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
                  <div>
                    <span className="platform-eyebrow">Traveller Request</span>
                    <h3 style={{ margin: "4px 0 8px" }}>{req.destination}</h3>
                    <p style={{ color: "#666", fontSize: "14px", margin: 0 }}>
                      Requested by <strong>{traveller?.name || "Traveller"}</strong> · Date: <strong>{dateStr}</strong>
                    </p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className="platform-eyebrow">Budget</span>
                    <strong style={{ fontSize: "20px", display: "block", color: "#e86227" }}>
                      {req.budget ? `₹${req.budget.toLocaleString("en-IN")}` : "Flexible"}
                    </strong>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: "12px",
                    background: "#fafafa",
                    padding: "14px",
                    borderRadius: "4px",
                    fontSize: "13px",
                  }}
                >
                  <div>
                    <span style={{ color: "#888", display: "block" }}>Duration</span>
                    <strong>{req.duration}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#888", display: "block" }}>Group size</span>
                    <strong>
                      {req.travellersCount} traveller{req.travellersCount === 1 ? "" : "s"}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "#888", display: "block" }}>Languages</span>
                    <strong>{req.language}</strong>
                  </div>
                </div>

                {req.interests && req.interests.length > 0 ? (
                  <div>
                    <span style={{ fontSize: "12px", color: "#777", display: "block", marginBottom: "4px" }}>
                      Interests
                    </span>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {req.interests.map((tag) => (
                        <span
                          key={tag}
                          style={{
                            fontSize: "12px",
                            padding: "3px 10px",
                            background: "#eee",
                            borderRadius: "12px",
                            color: "#444",
                          }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {req.additionalRequirements ? (
                  <div style={{ background: "#fff9f5", borderLeft: "3px solid #e86227", padding: "10px 14px", fontSize: "14px", color: "#444" }}>
                    <strong>Traveller Note:</strong> {req.additionalRequirements}
                  </div>
                ) : null}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "12px",
                    marginTop: "8px",
                    paddingTop: "14px",
                    borderTop: "1px solid #f0f0f0",
                  }}
                >
                  <button
                    className="platform-button platform-button-secondary"
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void handleRespond(req._id, "declined")}
                  >
                    Decline
                  </button>
                  <button
                    className="platform-button platform-button-primary"
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void handleRespond(req._id, "accepted")}
                  >
                    {isProcessing ? "Processing…" : "Accept request"} <span aria-hidden="true">✓</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
