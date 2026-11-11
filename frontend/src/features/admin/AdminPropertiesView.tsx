"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/src/context/AuthContext";
import { propertyService } from "@/src/services/property.service";
import type { Property } from "@/src/types/models";
import { ApiError } from "@/src/services/api/client";

export default function AdminPropertiesView() {
  const { session, loading: authLoading } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [notification, setNotification] = useState<string | null>(null);

  const fetchProperties = useCallback(async (activeFilter: "pending" | "approved" | "rejected" | "all" = filter) => {
    setLoading(true);
    setError(null);
    try {
      const res = await propertyService.getAdminProperties(activeFilter);
      setProperties(res.properties || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load properties.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    if (session?.user.role === "admin") {
      const timer = window.setTimeout(() => {
        void fetchProperties(filter);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [session, filter, fetchProperties]);

  const handleDecision = async (id: string, decision: "approved" | "rejected") => {
    const note = (reviewNotes[id] || "").trim();
    if (decision === "rejected" && !note) {
      alert("A rejection note is required so the owner understands the decision.");
      return;
    }

    setActionLoadingId(id);
    try {
      await propertyService.reviewProperty(id, decision, note || undefined);
      setNotification(`Property was successfully ${decision}.`);
      setProperties((prev) =>
        filter === "pending"
          ? prev.filter((p) => p._id !== id)
          : prev.map((p) => (p._id === id ? { ...p, verificationStatus: decision } : p))
      );
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed to review property.");
    } finally {
      setActionLoadingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="dashboard-access">
        <h1>Loading administrative portal…</h1>
      </div>
    );
  }

  if (session?.user.role !== "admin") {
    return (
      <div className="dashboard-access">
        <h1>Administrative Access Required</h1>
        <p>Only verified platform administrators can access this portal.</p>
        <Link href="/dashboard" className="platform-button platform-button-primary">
          Return to dashboard
        </Link>
      </div>
    );
  }

  return (
    <main className="platform-container dashboard-page">
      <div className="dashboard-heading">
        <div>
          <span className="platform-eyebrow">Platform Administration</span>
          <h1>Hotel & Property Review</h1>
          <p>
            Verify owner listings, addresses, and quality before publishing stays to the public Ghomoo marketplace.
          </p>
        </div>
        <div className="dashboard-heading-actions">
          <button
            className="platform-button platform-button-secondary"
            type="button"
            onClick={() => void fetchProperties(filter)}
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
          className="platform-button platform-button-secondary"
          style={{ padding: "8px 16px", fontSize: "13px" }}
        >
          Guide Applications
        </Link>
        <Link
          href="/admin/properties"
          className="platform-button platform-button-primary"
          style={{ padding: "8px 16px", fontSize: "13px" }}
        >
          Hotel & Property Listings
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
          }}
          role="status"
        >
          <span>✓ {notification}</span>
          <button type="button" onClick={() => setNotification(null)} style={{ background: "none", border: "none", cursor: "pointer" }}>
            ✕
          </button>
        </div>
      ) : null}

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

      {loading ? (
        <div style={{ padding: "40px", textAlign: "center", color: "#666" }}>
          Loading property listings…
        </div>
      ) : error ? (
        <div style={{ padding: "20px", background: "#fdf2f0", border: "1px solid #f3c7c3", color: "#b8483b", borderRadius: "4px" }}>
          {error}
        </div>
      ) : properties.length === 0 ? (
        <div className="dashboard-panel" style={{ padding: "48px 24px", textAlign: "center" }}>
          <h3>No properties in this view</h3>
          <p style={{ color: "#666" }}>There are currently no listings matching the {filter} status filter.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "24px" }}>
          {properties.map((prop) => {
            const owner = typeof prop.ownerId === "object" ? prop.ownerId : null;
            const isProcessing = actionLoadingId === prop._id;
            const isPending = prop.verificationStatus === "pending";

            return (
              <div
                key={prop._id}
                className="dashboard-panel"
                style={{ display: "flex", flexDirection: "column", gap: "18px", padding: "24px" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "16px" }}>
                  <div>
                    <span
                      style={{
                        display: "inline-block",
                        padding: "3px 8px",
                        fontSize: "11px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        borderRadius: "3px",
                        background:
                          prop.verificationStatus === "approved"
                            ? "#e6f4ea"
                            : prop.verificationStatus === "rejected"
                              ? "#fce8e6"
                              : "#fef7e0",
                        color:
                          prop.verificationStatus === "approved"
                            ? "#137333"
                            : prop.verificationStatus === "rejected"
                              ? "#c5221f"
                              : "#b06000",
                        marginBottom: "8px",
                      }}
                    >
                      {prop.verificationStatus}
                    </span>
                    <h3 style={{ margin: "0 0 6px", fontSize: "20px" }}>{prop.name}</h3>
                    <p style={{ margin: 0, color: "#666", fontSize: "14px" }}>
                      {prop.propertyType.replace("_", " ").toUpperCase()} · {prop.address}, {prop.city}, {prop.state}
                    </p>
                    <p style={{ margin: "4px 0 0", color: "#888", fontSize: "13px" }}>
                      Owner: <strong>{owner?.name || "Owner"}</strong> ({owner?.email || "No email"})
                    </p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className="platform-eyebrow">Nightly Rate</span>
                    <strong style={{ fontSize: "22px", display: "block", color: "#e86227" }}>
                      ₹{prop.pricePerDay.toLocaleString("en-IN")}
                    </strong>
                    <small style={{ color: "#777" }}>Up to {prop.maxGuests} guests</small>
                  </div>
                </div>

                <div style={{ fontSize: "14px", lineHeight: "1.6", color: "#444" }}>
                  {prop.description}
                </div>

                {prop.amenities && prop.amenities.length > 0 ? (
                  <div>
                    <span style={{ fontSize: "12px", color: "#777", display: "block", marginBottom: "4px" }}>
                      Amenities:
                    </span>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {prop.amenities.map((a) => (
                        <span key={a} style={{ fontSize: "12px", padding: "2px 8px", background: "#f0f0f0", borderRadius: "12px", color: "#555" }}>
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {prop.images && prop.images.length > 0 ? (
                  <div style={{ display: "flex", gap: "10px", overflowX: "auto", padding: "6px 0" }}>
                    {prop.images.map((img, idx) => (
                      <img
                        key={idx}
                        src={img}
                        alt=""
                        style={{ width: "120px", height: "80px", objectFit: "cover", borderRadius: "4px" }}
                      />
                    ))}
                  </div>
                ) : null}

                {isPending ? (
                  <div style={{ borderTop: "1px solid #eee", paddingTop: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
                    <label style={{ fontSize: "13px", fontWeight: 600, color: "#444" }}>
                      Reviewer Note (required for rejection)
                      <input
                        placeholder="Add evaluation note or reason if rejected..."
                        value={reviewNotes[prop._id] || ""}
                        onChange={(e) => setReviewNotes({ ...reviewNotes, [prop._id]: e.target.value })}
                        style={{ marginTop: "4px", width: "100%" }}
                      />
                    </label>

                    <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        className="platform-button platform-button-secondary"
                        disabled={isProcessing}
                        onClick={() => void handleDecision(prop._id, "rejected")}
                        style={{ color: "#c5221f" }}
                      >
                        Reject property
                      </button>
                      <button
                        type="button"
                        className="platform-button platform-button-primary"
                        disabled={isProcessing}
                        onClick={() => void handleDecision(prop._id, "approved")}
                      >
                        {isProcessing ? "Processing…" : "Approve & publish"} <span aria-hidden="true">✓</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
