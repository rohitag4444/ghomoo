"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/src/context/AuthContext";
import { propertyService, type CreatePropertyInput } from "@/src/services/property.service";
import type { Property, PropertyType, PropertyRoom } from "@/src/types/models";
import { ApiError } from "@/src/services/api/client";
import { resolveMediaUrl, DEFAULT_HOTEL_COVER } from "@/src/utils/image";

const PROPERTY_TYPES: PropertyType[] = [
  "hotel",
  "budget_hotel",
  "resort",
  "villa",
  "homestay",
  "cottage",
  "apartment",
  "heritage",
  "guest_house",
  "hostel",
  "lodge",
  "palace",
  "houseboat",
  "motel",
  "private_room",
  "pg",
  "other",
];

const STANDARD_AMENITIES = [
  "Free Wi-Fi",
  "Air conditioning",
  "Complimentary breakfast",
  "Swimming pool",
  "Parking on premises",
  "Restaurant & dining",
  "Room service",
  "Power backup",
  "24/7 Front desk",
  "Elevator / Lift",
  "Airport shuttle",
  "Pet friendly",
];

export default function AdminPropertiesView() {
  const { session, loading: authLoading } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [notification, setNotification] = useState<string | null>(null);

  // Admin In-Place Editing State
  const [editingPropId, setEditingPropId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<CreatePropertyInput> | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Confirmation modal state for approval
  const [confirmApproveId, setConfirmApproveId] = useState<string | null>(null);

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

  const startEditing = (prop: Property) => {
    setEditingPropId(prop._id);
    setEditError(null);
    setEditForm({
      name: prop.name,
      propertyType: prop.propertyType,
      propertySubtype: prop.propertySubtype || "",
      description: prop.description,
      address: prop.address || prop.location?.address || "",
      city: prop.city || prop.location?.city || "",
      state: prop.state || prop.location?.state || "",
      country: prop.country || prop.location?.country || "India",
      postalCode: prop.postalCode || prop.location?.postalCode || "",
      pricePerDay: prop.pricePerDay,
      maxGuests: prop.maxGuests || 2,
      contactPhone: prop.contactPhone || "",
      contactEmail: prop.contactEmail || "",
      amenities: [...(prop.amenities || [])],
      rooms: prop.rooms ? JSON.parse(JSON.stringify(prop.rooms)) : [],
      policies: prop.policies ? JSON.parse(JSON.stringify(prop.policies)) : {},
      images: prop.images ? [...prop.images] : [],
      videos: prop.videos ? JSON.parse(JSON.stringify(prop.videos)) : [],
    });
  };

  const cancelEditing = () => {
    setEditingPropId(null);
    setEditForm(null);
    setEditError(null);
  };

  const saveAdminEdits = async () => {
    if (!editingPropId || !editForm) return;

    if (!editForm.name || editForm.name.trim().length < 2) {
      setEditError("Property name must be at least 2 characters.");
      return;
    }
    if (!editForm.city || !editForm.city.trim()) {
      setEditError("City is required.");
      return;
    }
    if (!editForm.address || !editForm.address.trim()) {
      setEditError("Address is required.");
      return;
    }

    setSavingEdit(true);
    setEditError(null);

    try {
      const res = await propertyService.adminUpdateProperty(editingPropId, editForm);
      setProperties((prev) =>
        prev.map((p) => (p._id === editingPropId ? { ...p, ...res.property } : p))
      );
      setNotification(`Changes to "${res.property.name}" successfully saved in database.`);
      setEditingPropId(null);
      setEditForm(null);
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : "Failed to save property changes.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDecision = async (id: string, decision: "approved" | "rejected") => {
    const note = (reviewNotes[id] || "").trim();
    if (decision === "rejected" && !note) {
      alert("A rejection note is required so the owner understands the decision.");
      return;
    }

    setActionLoadingId(id);
    try {
      await propertyService.reviewProperty(id, decision, note || undefined);
      setNotification(`Property was successfully ${decision} and database status updated.`);
      setProperties((prev) =>
        filter === "pending"
          ? prev.filter((p) => p._id !== id)
          : prev.map((p) => (p._id === id ? { ...p, verificationStatus: decision } : p))
      );
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed to review property.");
    } finally {
      setActionLoadingId(null);
      setConfirmApproveId(null);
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
            Review submitted stays, edit details before approval, and publish verified properties to the Ghomoo marketplace.
          </p>
        </div>
        <div className="dashboard-heading-actions">
          <button
            className="platform-button platform-button-secondary"
            type="button"
            onClick={() => void fetchProperties(filter)}
            disabled={loading}
          >
            Refresh listings
          </button>
        </div>
      </div>

      {notification && (
        <div
          role="status"
          style={{
            padding: "12px 18px",
            background: "#e6f4ea",
            border: "1px solid #ceead6",
            borderRadius: "6px",
            color: "#137333",
            marginBottom: "20px",
            fontSize: "14px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>✓ {notification}</span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            style={{ background: "none", border: "none", color: "#137333", cursor: "pointer", fontSize: "16px" }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="dashboard-tabs" style={{ marginBottom: "24px" }}>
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
            const isEditing = editingPropId === prop._id;

            return (
              <div
                key={prop._id}
                className="dashboard-panel"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "18px",
                  padding: "24px",
                  border: isEditing ? "2px solid #173D32" : undefined,
                  background: isEditing ? "#fafaf9" : "#fff",
                }}
              >
                {/* Header Row */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "16px" }}>
                  <div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "8px", flexWrap: "wrap" }}>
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
                        }}
                      >
                        {prop.verificationStatus}
                      </span>
                      {prop.adminEditedAt && (
                        <span style={{ fontSize: "11px", background: "#e0f2fe", color: "#0369a1", padding: "3px 8px", borderRadius: "3px", fontWeight: 600 }}>
                          Admin Edited: {new Date(prop.adminEditedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <h3 style={{ margin: "0 0 6px", fontSize: "20px" }}>{prop.name}</h3>
                    <p style={{ margin: 0, color: "#666", fontSize: "14px" }}>
                      {prop.propertyType.replace("_", " ").toUpperCase()} {prop.propertySubtype ? `· ${prop.propertySubtype}` : ""} · {prop.address || prop.location?.address}, {prop.city || prop.location?.city}, {prop.state || prop.location?.state}
                    </p>
                    <p style={{ margin: "4px 0 0", color: "#888", fontSize: "13px" }}>
                      Owner: <strong>{prop.legalOwnerName || owner?.name || "Owner"}</strong> ({prop.contactEmail || owner?.email || "No email"}) · Tel: {prop.contactPhone || "Not provided"}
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

                {/* EDITING FORM PANEL */}
                {isEditing && editForm ? (
                  <div style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", padding: "20px", display: "grid", gap: "16px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #eee", paddingBottom: "10px" }}>
                      <h4 style={{ margin: 0, color: "#173D32", fontSize: "16px" }}>Edit Property Details (Admin Mode)</h4>
                      <button type="button" onClick={cancelEditing} style={{ background: "none", border: "none", cursor: "pointer", color: "#666" }}>✕ Close</button>
                    </div>

                    {editError && (
                      <div style={{ padding: "8px 12px", background: "#fef2f2", color: "#991b1b", borderRadius: "4px", fontSize: "13px" }}>
                        {editError}
                      </div>
                    )}

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px" }}>
                      <label style={{ fontSize: "13px", display: "block" }}>
                        <strong>Property Name:</strong>
                        <input
                          type="text"
                          value={editForm.name || ""}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          style={{ width: "100%", marginTop: "4px", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
                        />
                      </label>

                      <label style={{ fontSize: "13px", display: "block" }}>
                        <strong>Property Type:</strong>
                        <select
                          value={editForm.propertyType || "hotel"}
                          onChange={(e) => setEditForm({ ...editForm, propertyType: e.target.value as PropertyType })}
                          style={{ width: "100%", marginTop: "4px", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
                        >
                          {PROPERTY_TYPES.map((t) => (
                            <option key={t} value={t}>{t.replace("_", " ").toUpperCase()}</option>
                          ))}
                        </select>
                      </label>

                      <label style={{ fontSize: "13px", display: "block" }}>
                        <strong>Property Subtype:</strong>
                        <input
                          type="text"
                          value={editForm.propertySubtype || ""}
                          onChange={(e) => setEditForm({ ...editForm, propertySubtype: e.target.value })}
                          style={{ width: "100%", marginTop: "4px", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
                        />
                      </label>

                      <label style={{ fontSize: "13px", display: "block" }}>
                        <strong>Base Price per Night (₹):</strong>
                        <input
                          type="number"
                          value={editForm.pricePerDay || 0}
                          onChange={(e) => setEditForm({ ...editForm, pricePerDay: Number(e.target.value) })}
                          style={{ width: "100%", marginTop: "4px", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
                        />
                      </label>

                      <label style={{ fontSize: "13px", display: "block" }}>
                        <strong>Max Guests:</strong>
                        <input
                          type="number"
                          value={editForm.maxGuests || 2}
                          onChange={(e) => setEditForm({ ...editForm, maxGuests: Number(e.target.value) })}
                          style={{ width: "100%", marginTop: "4px", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
                        />
                      </label>

                      <label style={{ fontSize: "13px", display: "block" }}>
                        <strong>Contact Phone:</strong>
                        <input
                          type="text"
                          value={editForm.contactPhone || ""}
                          onChange={(e) => setEditForm({ ...editForm, contactPhone: e.target.value })}
                          style={{ width: "100%", marginTop: "4px", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
                        />
                      </label>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: "10px" }}>
                      <label style={{ fontSize: "13px" }}>
                        <strong>Street Address:</strong>
                        <input
                          type="text"
                          value={editForm.address || ""}
                          onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                          style={{ width: "100%", marginTop: "4px", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
                        />
                      </label>
                      <label style={{ fontSize: "13px" }}>
                        <strong>City:</strong>
                        <input
                          type="text"
                          value={editForm.city || ""}
                          onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                          style={{ width: "100%", marginTop: "4px", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
                        />
                      </label>
                      <label style={{ fontSize: "13px" }}>
                        <strong>State:</strong>
                        <input
                          type="text"
                          value={editForm.state || ""}
                          onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                          style={{ width: "100%", marginTop: "4px", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
                        />
                      </label>
                      <label style={{ fontSize: "13px" }}>
                        <strong>Postal Code:</strong>
                        <input
                          type="text"
                          value={editForm.postalCode || ""}
                          onChange={(e) => setEditForm({ ...editForm, postalCode: e.target.value })}
                          style={{ width: "100%", marginTop: "4px", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
                        />
                      </label>
                    </div>

                    <label style={{ fontSize: "13px", display: "block" }}>
                      <strong>Description:</strong>
                      <textarea
                        rows={4}
                        value={editForm.description || ""}
                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                        style={{ width: "100%", marginTop: "4px", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
                      />
                    </label>

                    {/* Amenities Toggle */}
                    <div>
                      <strong style={{ fontSize: "13px", display: "block", marginBottom: "6px" }}>Amenities:</strong>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {STANDARD_AMENITIES.map((am) => {
                          const active = (editForm.amenities || []).includes(am);
                          return (
                            <button
                              key={am}
                              type="button"
                              onClick={() => {
                                const cur = editForm.amenities || [];
                                const next = active ? cur.filter((x) => x !== am) : [...cur, am];
                                setEditForm({ ...editForm, amenities: next });
                              }}
                              style={{
                                fontSize: "12px",
                                padding: "4px 10px",
                                borderRadius: "4px",
                                border: active ? "1px solid #173D32" : "1px solid #ccc",
                                background: active ? "#eef7f2" : "#fff",
                                color: active ? "#173D32" : "#555",
                                cursor: "pointer",
                              }}
                            >
                              {active ? "✓ " : "+ "} {am}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Rooms Configuration Editor */}
                    <div>
                      <strong style={{ fontSize: "13px", display: "block", marginBottom: "8px" }}>Rooms ({editForm.rooms?.length || 0}):</strong>
                      <div style={{ display: "grid", gap: "10px" }}>
                        {(editForm.rooms || []).map((rm, rIdx) => (
                          <div key={rIdx} style={{ border: "1px solid #e2e8f0", borderRadius: "6px", padding: "10px", background: "#f8fafc", display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr auto", gap: "8px", alignItems: "center" }}>
                            <input
                              type="text"
                              value={rm.name}
                              placeholder="Room Name"
                              onChange={(e) => {
                                const nextRooms = [...(editForm.rooms || [])];
                                nextRooms[rIdx] = { ...nextRooms[rIdx], name: e.target.value };
                                setEditForm({ ...editForm, rooms: nextRooms });
                              }}
                              style={{ padding: "6px", fontSize: "12px", borderRadius: "4px", border: "1px solid #ccc" }}
                            />
                            <input
                              type="number"
                              value={rm.pricePerNight}
                              placeholder="₹ / night"
                              onChange={(e) => {
                                const nextRooms = [...(editForm.rooms || [])];
                                nextRooms[rIdx] = { ...nextRooms[rIdx], pricePerNight: Number(e.target.value) };
                                setEditForm({ ...editForm, rooms: nextRooms });
                              }}
                              style={{ padding: "6px", fontSize: "12px", borderRadius: "4px", border: "1px solid #ccc" }}
                            />
                            <input
                              type="number"
                              value={rm.maxGuests}
                              placeholder="Max guests"
                              onChange={(e) => {
                                const nextRooms = [...(editForm.rooms || [])];
                                nextRooms[rIdx] = { ...nextRooms[rIdx], maxGuests: Number(e.target.value) };
                                setEditForm({ ...editForm, rooms: nextRooms });
                              }}
                              style={{ padding: "6px", fontSize: "12px", borderRadius: "4px", border: "1px solid #ccc" }}
                            />
                            <input
                              type="number"
                              value={rm.totalRooms}
                              placeholder="Total units"
                              onChange={(e) => {
                                const nextRooms = [...(editForm.rooms || [])];
                                nextRooms[rIdx] = { ...nextRooms[rIdx], totalRooms: Number(e.target.value) };
                                setEditForm({ ...editForm, rooms: nextRooms });
                              }}
                              style={{ padding: "6px", fontSize: "12px", borderRadius: "4px", border: "1px solid #ccc" }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const nextRooms = (editForm.rooms || []).filter((_, i) => i !== rIdx);
                                setEditForm({ ...editForm, rooms: nextRooms });
                              }}
                              style={{ color: "#c5221f", background: "none", border: "none", cursor: "pointer", fontSize: "16px" }}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const newRoom: PropertyRoom = {
                              name: "Deluxe Room",
                              pricePerNight: editForm.pricePerDay || 2500,
                              totalRooms: 1,
                              availableRooms: 1,
                              maxGuests: 2,
                              bedDetails: [{ bedType: "double", count: 1 }],
                              roomSize: { value: 250, unit: "sqft" },
                              amenities: ["Air conditioning", "Attached bathroom"],
                              images: [],
                              videos: [],
                            };
                            setEditForm({ ...editForm, rooms: [...(editForm.rooms || []), newRoom] });
                          }}
                          style={{ padding: "6px 12px", fontSize: "12px", alignSelf: "flex-start", cursor: "pointer", border: "1px dashed #999", borderRadius: "4px", background: "#fff" }}
                        >
                          + Add Room Type
                        </button>
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "12px", borderTop: "1px solid #eee", paddingTop: "12px" }}>
                      <button
                        type="button"
                        className="platform-button platform-button-secondary"
                        onClick={cancelEditing}
                        disabled={savingEdit}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="platform-button platform-button-primary"
                        onClick={() => void saveAdminEdits()}
                        disabled={savingEdit}
                      >
                        {savingEdit ? "Saving…" : "Save Changes to Database"} ✓
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ fontSize: "14px", lineHeight: "1.6", color: "#444" }}>
                      {prop.description}
                    </div>

                    {/* Amenities Display */}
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

                    {/* Photos Display (with resolveMediaUrl and fallback) */}
                    {prop.images && prop.images.length > 0 ? (
                      <div>
                        <span style={{ fontSize: "12px", color: "#777", display: "block", marginBottom: "4px" }}>
                          Property Photos ({prop.images.length}):
                        </span>
                        <div style={{ display: "flex", gap: "10px", overflowX: "auto", padding: "6px 0" }}>
                          {prop.images.map((img, idx) => (
                            <img
                              key={idx}
                              src={resolveMediaUrl(img)}
                              alt=""
                              onError={(e) => {
                                e.currentTarget.src = DEFAULT_HOTEL_COVER;
                              }}
                              style={{ width: "120px", height: "80px", objectFit: "cover", borderRadius: "4px", border: "1px solid #cbd5e1", flexShrink: 0 }}
                            />
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {/* Property Videos */}
                    {prop.videos && prop.videos.length > 0 ? (
                      <div>
                        <span style={{ fontSize: "12px", color: "#173D32", fontWeight: 600, display: "block", marginBottom: "6px" }}>
                          📹 Property Walkthrough Videos ({prop.videos.length}/2):
                        </span>
                        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                          {prop.videos.map((vid, vIdx) => (
                            <div key={vIdx} style={{ maxWidth: "260px", borderRadius: "6px", overflow: "hidden", border: "1px solid #cbd5e1", background: "#000" }}>
                              <video
                                src={resolveMediaUrl(vid.url)}
                                controls
                                style={{ width: "100%", maxHeight: "150px", display: "block" }}
                              />
                              <div style={{ padding: "6px 10px", background: "#f8fafc", color: "#333", fontSize: "11px" }}>
                                {vid.title || "Walkthrough Tour"} {vid.sizeBytes ? `(${(vid.sizeBytes / (1024 * 1024)).toFixed(1)} MB)` : ""}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {/* Room Types Display (with photos and videos) */}
                    {prop.rooms && prop.rooms.length > 0 ? (
                      <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "12px" }}>
                        <span style={{ fontSize: "13px", fontWeight: 700, color: "#173D32", display: "block", marginBottom: "8px" }}>
                          Room Types ({prop.rooms.length}):
                        </span>
                        <div style={{ display: "grid", gap: "10px" }}>
                          {prop.rooms.map((room, rIdx) => (
                            <div key={rIdx} style={{ padding: "10px", background: "#fff", border: "1px solid #cbd5e1", borderRadius: "4px" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                                <strong style={{ fontSize: "14px" }}>{room.name}</strong>
                                <span style={{ color: "#e86227", fontWeight: 600, fontSize: "13px" }}>₹{room.pricePerNight} / night</span>
                              </div>
                              <p style={{ margin: "2px 0 6px", fontSize: "12px", color: "#666" }}>
                                {room.maxGuests} guests · {room.totalRooms} units total
                              </p>
                              {room.images && room.images.length > 0 && (
                                <div style={{ display: "flex", gap: "6px", overflowX: "auto", margin: "6px 0" }}>
                                  {room.images.map((rImg, i) => (
                                    <img
                                      key={i}
                                      src={resolveMediaUrl(rImg)}
                                      alt=""
                                      onError={(e) => {
                                        e.currentTarget.src = DEFAULT_HOTEL_COVER;
                                      }}
                                      style={{ width: "60px", height: "45px", objectFit: "cover", borderRadius: "3px", border: "1px solid #cbd5e1" }}
                                    />
                                  ))}
                                </div>
                              )}
                              {room.videos && room.videos.length > 0 && (
                                <div style={{ marginTop: "6px" }}>
                                  <small style={{ fontWeight: 600, color: "#173D32" }}>Room Video:</small>
                                  <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                                    {room.videos.map((rVid, vi) => (
                                      <video
                                        key={vi}
                                        src={resolveMediaUrl(rVid.url)}
                                        controls
                                        style={{ width: "160px", maxHeight: "100px", borderRadius: "4px", backgroundColor: "#000" }}
                                      />
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </>
                )}

                {/* Review & Action Bar */}
                <div style={{ borderTop: "1px solid #eee", paddingTop: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
                  {isPending && !isEditing && (
                    <label style={{ fontSize: "13px", fontWeight: 600, color: "#444" }}>
                      Reviewer Note (required for rejection)
                      <input
                        placeholder="Add evaluation note or reason if rejected..."
                        value={reviewNotes[prop._id] || ""}
                        onChange={(e) => setReviewNotes({ ...reviewNotes, [prop._id]: e.target.value })}
                        style={{ marginTop: "4px", width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
                      />
                    </label>
                  )}

                  <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", flexWrap: "wrap" }}>
                    {!isEditing && (
                      <button
                        type="button"
                        className="platform-button platform-button-secondary"
                        onClick={() => startEditing(prop)}
                        style={{ borderColor: "#173D32", color: "#173D32" }}
                      >
                        ✏ Edit Property
                      </button>
                    )}

                    {isPending && !isEditing && (
                      <>
                        <button
                          type="button"
                          className="platform-button platform-button-secondary"
                          disabled={isProcessing}
                          onClick={() => void handleDecision(prop._id, "rejected")}
                          style={{ color: "#c5221f" }}
                        >
                          Reject property
                        </button>

                        {confirmApproveId === prop._id ? (
                          <div style={{ display: "inline-flex", gap: "8px", alignItems: "center" }}>
                            <span style={{ fontSize: "12px", color: "#137333", fontWeight: 600 }}>Confirm publication?</span>
                            <button
                              type="button"
                              className="platform-button platform-button-primary"
                              disabled={isProcessing}
                              onClick={() => void handleDecision(prop._id, "approved")}
                              style={{ background: "#137333" }}
                            >
                              Yes, Publish
                            </button>
                            <button
                              type="button"
                              className="platform-button platform-button-secondary"
                              onClick={() => setConfirmApproveId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="platform-button platform-button-primary"
                            disabled={isProcessing}
                            onClick={() => setConfirmApproveId(prop._id)}
                          >
                            {isProcessing ? "Processing…" : "Approve & publish"} <span aria-hidden="true">✓</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}