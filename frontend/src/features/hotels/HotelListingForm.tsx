"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  propertyService,
  type CreatePropertyInput,
} from "@/src/services/property.service";
import type { PropertyType } from "@/src/types/models";
import { ApiError } from "@/src/services/api/client";

const AMENITY_OPTIONS = [
  "Free Wi-Fi",
  "Air conditioning",
  "Complimentary breakfast",
  "Swimming pool",
  "Parking on premises",
  "Restaurant & dining",
  "Room service",
  "Fitness center / Gym",
  "Airport transfer",
  "Family friendly",
  "Pet friendly",
  "Power backup",
  "24/7 Front desk",
  "Daily housekeeping",
  "Hot water",
];

const PROPERTY_TYPES: { value: PropertyType; label: string; desc: string }[] = [
  { value: "homestay", label: "Homestay", desc: "Local family stay with authentic hospitality" },
  { value: "budget_hotel", label: "Boutique / Hotel", desc: "Private rooms with hotel-grade amenities" },
  { value: "guest_house", label: "Guest House", desc: "Cozy independent traveler lodge" },
  { value: "hostel", label: "Hostel / Backpacker", desc: "Social stays with shared or private options" },
  { value: "private_room", label: "Private Suite", desc: "Dedicated room within a historic or modern home" },
  { value: "pg", label: "Paying Guest / Extended Stay", desc: "Longer duration stays with home comforts" },
];

const DRAFT_KEY = "ghomoo_property_listing_draft_v1";

const initialForm: CreatePropertyInput = {
  name: "",
  propertyType: "budget_hotel",
  description: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  postalCode: "",
  pricePerDay: 3500,
  maxGuests: 2,
  amenities: ["Free Wi-Fi", "Air conditioning", "Complimentary breakfast"],
  images: [
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=85",
  ],
  contactPhone: "+91 ",
  checkInTime: "12:00",
  checkOutTime: "11:00",
};

export default function HotelListingForm() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<CreatePropertyInput>(initialForm);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [draftNotice, setDraftNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successPropertyId, setSuccessPropertyId] = useState<string | null>(null);

  // Restore draft from localStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(DRAFT_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setFormData((prev) => ({ ...prev, ...parsed }));
          setDraftNotice(true);
        }
      } catch {
        // ignore JSON errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Persist draft to localStorage on change
  const updateField = <K extends keyof CreatePropertyInput>(
    key: K,
    value: CreatePropertyInput[K]
  ) => {
    setFormData((prev) => {
      const updated = { ...prev, [key]: value };
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(updated));
      } catch {
        // quota exceeded
      }
      return updated;
    });
  };

  const clearDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
    setFormData(initialForm);
    setDraftNotice(false);
    setStep(1);
  };

  const toggleAmenity = (amenity: string) => {
    const current = formData.amenities || [];
    const next = current.includes(amenity)
      ? current.filter((a) => a !== amenity)
      : [...current, amenity];
    updateField("amenities", next);
  };

  const addImage = () => {
    if (!newImageUrl.trim()) return;
    try {
      new URL(newImageUrl.trim());
      updateField("images", [...formData.images, newImageUrl.trim()]);
      setNewImageUrl("");
    } catch {
      setError("Please enter a valid HTTP/HTTPS image URL.");
    }
  };

  const removeImage = (index: number) => {
    const filtered = formData.images.filter((_, i) => i !== index);
    updateField("images", filtered);
  };

  // Validation before advancing steps
  const validateStep = (currentStep: number): boolean => {
    setError(null);
    if (currentStep === 1) {
      if (!formData.name.trim() || formData.name.trim().length < 2) {
        setError("Please enter a valid property name (at least 2 characters).");
        return false;
      }
      if (!formData.description.trim() || formData.description.trim().length < 30) {
        setError("Please provide a description of at least 30 characters.");
        return false;
      }
    } else if (currentStep === 2) {
      if (!formData.address.trim()) {
        setError("Please provide a street address.");
        return false;
      }
      if (!formData.city.trim()) {
        setError("Please enter the city.");
        return false;
      }
      if (!formData.state.trim()) {
        setError("Please enter the state or region.");
        return false;
      }
    } else if (currentStep === 3) {
      if (formData.pricePerDay <= 0) {
        setError("Please enter a positive nightly rate in INR.");
        return false;
      }
      if (formData.maxGuests < 1) {
        setError("Maximum guests must be at least 1.");
        return false;
      }
    } else if (currentStep === 4) {
      if (formData.amenities.length === 0) {
        setError("Please select at least one amenity.");
        return false;
      }
    } else if (currentStep === 5) {
      if (formData.images.length === 0) {
        setError("Please provide at least one photo URL for your property.");
        return false;
      }
    } else if (currentStep === 6) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(formData.checkInTime)) {
        setError("Check-in time must use HH:mm format (e.g. 12:00).");
        return false;
      }
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(formData.checkOutTime)) {
        setError("Check-out time must use HH:mm format (e.g. 11:00).");
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(s + 1, 7));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleBack = () => {
    setError(null);
    setStep((s) => Math.max(s - 1, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(1) || !validateStep(2) || !validateStep(3) || !validateStep(5) || !validateStep(6)) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await propertyService.createProperty(formData);
      localStorage.removeItem(DRAFT_KEY);
      setSuccessPropertyId(res.property._id);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Failed to submit property listing.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (successPropertyId) {
    return (
      <div className="dashboard-panel" style={{ padding: "48px 32px", textAlign: "center", maxWidth: "640px", margin: "0 auto" }}>
        <div style={{ width: "64px", height: "64px", background: "#f2faf4", color: "#275e46", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "32px", margin: "0 auto 20px" }}>
          ✓
        </div>
        <span className="platform-eyebrow">Listing Submitted for Review</span>
        <h2 style={{ margin: "8px 0 16px", fontFamily: '"Playfair Display", Georgia, serif' }}>
          {formData.name} is on its way.
        </h2>
        <p style={{ color: "var(--platform-muted)", lineHeight: "1.7", marginBottom: "28px" }}>
          Our administrative review team verifies every hotel and homestay partner before publication to ensure quality standards. You can monitor review status and manage room inventory directly from your owner dashboard.
        </p>
        <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/hotel-dashboard" className="platform-button platform-button-primary">
            Go to Property Dashboard <span aria-hidden="true">↗</span>
          </Link>
          <button
            type="button"
            className="platform-button platform-button-secondary"
            onClick={() => {
              setSuccessPropertyId(null);
              setFormData(initialForm);
              setStep(1);
            }}
          >
            Add another property
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-panel" style={{ maxWidth: "860px", margin: "0 auto" }}>
      {draftNotice ? (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 16px", background: "#fbf8f2", border: "1px solid #ebd9c3", borderRadius: "4px", marginBottom: "20px", fontSize: "13px", color: "#664d27" }}>
          <span>📝 Restored an unsaved listing draft from your browser.</span>
          <button type="button" onClick={clearDraft} style={{ background: "none", border: "none", textDecoration: "underline", color: "#664d27", cursor: "pointer", fontWeight: 600 }}>
            Discard draft
          </button>
        </div>
      ) : null}

      {/* Progress Steps Header */}
      <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f0ede4", paddingBottom: "18px", marginBottom: "28px", overflowX: "auto" }}>
        {[
          { num: 1, label: "Basic Info" },
          { num: 2, label: "Location" },
          { num: 3, label: "Pricing & Capacity" },
          { num: 4, label: "Amenities" },
          { num: 5, label: "Photos" },
          { num: 6, label: "Policies" },
          { num: 7, label: "Review" },
        ].map((item) => (
          <div
            key={item.num}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              opacity: step === item.num ? 1 : step > item.num ? 0.8 : 0.45,
              fontWeight: step === item.num ? 700 : 500,
              color: step === item.num ? "var(--platform-accent, #e86227)" : "inherit",
              fontSize: "13px",
              whiteSpace: "nowrap",
              padding: "0 8px",
            }}
          >
            <span
              style={{
                width: "24px",
                height: "24px",
                borderRadius: "50%",
                background: step === item.num ? "var(--platform-accent, #e86227)" : step > item.num ? "#275e46" : "#eee",
                color: step >= item.num ? "#fff" : "#777",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "11px",
              }}
            >
              {step > item.num ? "✓" : item.num}
            </span>
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      {error ? (
        <div style={{ padding: "14px 18px", background: "#fdf2f0", border: "1px solid #f3c7c3", color: "#b8483b", borderRadius: "4px", marginBottom: "24px", fontSize: "14px" }} role="alert">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit}>
        {/* Step 1: Basic Information */}
        {step === 1 && (
          <div>
            <span className="platform-eyebrow">Step 1 of 7</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 20px" }}>
              Tell us about your property
            </h2>

            <label className="platform-field-label" htmlFor="prop-name">
              Property Name *
              <input
                id="prop-name"
                placeholder="e.g. The Amber Haveli Heritage Retreat"
                value={formData.name}
                onChange={(e) => updateField("name", e.target.value)}
                required
              />
            </label>

            <div style={{ margin: "20px 0" }}>
              <span className="platform-field-label" style={{ display: "block", marginBottom: "8px" }}>
                Property Type *
              </span>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "10px" }}>
                {PROPERTY_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => updateField("propertyType", t.value)}
                    style={{
                      textAlign: "left",
                      padding: "12px 14px",
                      border: formData.propertyType === t.value ? "2px solid var(--platform-accent, #e86227)" : "1px solid #e0ded8",
                      borderRadius: "6px",
                      background: formData.propertyType === t.value ? "#fffaf5" : "#fff",
                      cursor: "pointer",
                      transition: "all 150ms ease",
                    }}
                  >
                    <strong style={{ display: "block", color: "#1c221b", fontSize: "14px" }}>{t.label}</strong>
                    <small style={{ color: "#777", fontSize: "12px" }}>{t.desc}</small>
                  </button>
                ))}
              </div>
            </div>

            <label className="platform-field-label" htmlFor="prop-desc">
              Description *
              <small>Detail your story, architectural highlights, surrounding ambiance, and what makes stays here special.</small>
              <textarea
                id="prop-desc"
                rows={5}
                placeholder="Set against the backdrop of the Aravalli hills, our heritage property offers quiet courtyards, traditional Jharokhas, and authentic Rajasthani dining..."
                value={formData.description}
                onChange={(e) => updateField("description", e.target.value)}
                required
              />
            </label>

            <label className="platform-field-label" htmlFor="prop-phone">
              Property Manager Phone
              <input
                id="prop-phone"
                placeholder="+91 9876543210"
                value={formData.contactPhone}
                onChange={(e) => updateField("contactPhone", e.target.value)}
              />
            </label>
          </div>
        )}

        {/* Step 2: Location */}
        {step === 2 && (
          <div>
            <span className="platform-eyebrow">Step 2 of 7</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 20px" }}>
              Where is your property located?
            </h2>

            <label className="platform-field-label" htmlFor="prop-addr">
              Street Address *
              <input
                id="prop-addr"
                placeholder="e.g. 12, Chandpole Bazaar, Old City"
                value={formData.address}
                onChange={(e) => updateField("address", e.target.value)}
                required
              />
            </label>

            <div className="form-grid-two">
              <label className="platform-field-label" htmlFor="prop-city">
                City / Destination *
                <input
                  id="prop-city"
                  placeholder="e.g. Jaipur"
                  value={formData.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  required
                />
              </label>

              <label className="platform-field-label" htmlFor="prop-state">
                State / Region *
                <input
                  id="prop-state"
                  placeholder="e.g. Rajasthan"
                  value={formData.state}
                  onChange={(e) => updateField("state", e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="form-grid-two">
              <label className="platform-field-label" htmlFor="prop-postal">
                Postal Code (PIN)
                <input
                  id="prop-postal"
                  placeholder="302001"
                  value={formData.postalCode}
                  onChange={(e) => updateField("postalCode", e.target.value)}
                />
              </label>

              <label className="platform-field-label" htmlFor="prop-country">
                Country
                <input
                  id="prop-country"
                  value={formData.country}
                  onChange={(e) => updateField("country", e.target.value)}
                  required
                />
              </label>
            </div>
          </div>
        )}

        {/* Step 3: Pricing & Capacity */}
        {step === 3 && (
          <div>
            <span className="platform-eyebrow">Step 3 of 7</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 20px" }}>
              Pricing & guest capacity
            </h2>

            <div className="form-grid-two">
              <label className="platform-field-label" htmlFor="prop-price">
                Base Nightly Rate (₹ INR) *
                <small>The standard nightly stay price for up to standard occupancy.</small>
                <input
                  id="prop-price"
                  type="number"
                  min={100}
                  max={500000}
                  value={formData.pricePerDay}
                  onChange={(e) => updateField("pricePerDay", Number(e.target.value))}
                  required
                />
              </label>

              <label className="platform-field-label" htmlFor="prop-max-guests">
                Maximum Guests per Booking *
                <small>Total guests accommodated across the stay.</small>
                <input
                  id="prop-max-guests"
                  type="number"
                  min={1}
                  max={50}
                  value={formData.maxGuests}
                  onChange={(e) => updateField("maxGuests", Number(e.target.value))}
                  required
                />
              </label>
            </div>
          </div>
        )}

        {/* Step 4: Amenities */}
        {step === 4 && (
          <div>
            <span className="platform-eyebrow">Step 4 of 7</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 20px" }}>
              Amenities & facilities
            </h2>
            <p style={{ color: "#666", fontSize: "14px", marginBottom: "20px" }}>
              Select all available conveniences. Travellers frequently filter stays based on these options.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px" }}>
              {AMENITY_OPTIONS.map((amenity) => {
                const isSelected = (formData.amenities || []).includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "12px 14px",
                      border: isSelected ? "2px solid var(--platform-accent, #e86227)" : "1px solid #e0ded8",
                      background: isSelected ? "#fffaf5" : "#fff",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "14px",
                      color: isSelected ? "var(--platform-accent, #e86227)" : "#333",
                      fontWeight: isSelected ? 600 : 400,
                      textAlign: "left",
                    }}
                  >
                    <span>{isSelected ? "✓" : "+"}</span>
                    <span>{amenity}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 5: Photos */}
        {step === 5 && (
          <div>
            <span className="platform-eyebrow">Step 5 of 7</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 20px" }}>
              Property photography
            </h2>
            <p style={{ color: "#666", fontSize: "14px", marginBottom: "20px" }}>
              High-resolution imagery of courtyards, bedrooms, views, and bathrooms builds traveler confidence. Provide publicly accessible image URLs.
            </p>

            <div style={{ display: "flex", gap: "10px", marginBottom: "24px" }}>
              <input
                placeholder="Paste an image URL (https://...)"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                style={{ flex: 1 }}
              />
              <button
                type="button"
                className="platform-button platform-button-secondary"
                onClick={addImage}
              >
                Add photo
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "14px" }}>
              {formData.images.map((url, idx) => (
                <div
                  key={idx}
                  style={{
                    position: "relative",
                    height: "140px",
                    borderRadius: "6px",
                    overflow: "hidden",
                    border: "1px solid #ddd",
                  }}
                >
                  <img
                    src={url}
                    alt={`Property preview ${idx + 1}`}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    style={{
                      position: "absolute",
                      top: "6px",
                      right: "6px",
                      background: "rgba(0,0,0,0.65)",
                      color: "#fff",
                      border: "none",
                      borderRadius: "50%",
                      width: "24px",
                      height: "24px",
                      cursor: "pointer",
                      fontSize: "12px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    title="Remove image"
                  >
                    ✕
                  </button>
                  {idx === 0 ? (
                    <span
                      style={{
                        position: "absolute",
                        bottom: "6px",
                        left: "6px",
                        background: "rgba(23,61,50,0.85)",
                        color: "#fff",
                        fontSize: "10px",
                        padding: "2px 6px",
                        borderRadius: "3px",
                      }}
                    >
                      Cover photo
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 6: Policies */}
        {step === 6 && (
          <div>
            <span className="platform-eyebrow">Step 6 of 7</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 20px" }}>
              Check-in & house policies
            </h2>

            <div className="form-grid-two">
              <label className="platform-field-label" htmlFor="check-in-time">
                Check-in time (HH:mm) *
                <input
                  id="check-in-time"
                  placeholder="12:00"
                  value={formData.checkInTime}
                  onChange={(e) => updateField("checkInTime", e.target.value)}
                  required
                />
              </label>

              <label className="platform-field-label" htmlFor="check-out-time">
                Check-out time (HH:mm) *
                <input
                  id="check-out-time"
                  placeholder="11:00"
                  value={formData.checkOutTime}
                  onChange={(e) => updateField("checkOutTime", e.target.value)}
                  required
                />
              </label>
            </div>
          </div>
        )}

        {/* Step 7: Review & Submission */}
        {step === 7 && (
          <div>
            <span className="platform-eyebrow">Step 7 of 7</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 20px" }}>
              Review listing details
            </h2>
            <p style={{ color: "#666", fontSize: "14px", marginBottom: "20px" }}>
              Review all details before submitting for evaluation. Once approved, this property will be publicly discoverable on the Ghomoo marketplace.
            </p>

            <div style={{ background: "#fafafa", borderRadius: "8px", padding: "20px", display: "grid", gap: "16px", marginBottom: "24px" }}>
              <div>
                <span style={{ fontSize: "12px", color: "#888", textTransform: "uppercase" }}>Property</span>
                <h3 style={{ margin: "4px 0" }}>{formData.name}</h3>
                <p style={{ margin: 0, color: "#555", fontSize: "14px" }}>
                  {formData.propertyType.replace("_", " ").toUpperCase()} · {formData.city}, {formData.state}
                </p>
              </div>

              <div>
                <span style={{ fontSize: "12px", color: "#888", textTransform: "uppercase" }}>Nightly Rate & Capacity</span>
                <p style={{ margin: "4px 0 0", fontSize: "15px", fontWeight: 600 }}>
                  ₹{formData.pricePerDay.toLocaleString("en-IN")} / night · Up to {formData.maxGuests} guests
                </p>
              </div>

              <div>
                <span style={{ fontSize: "12px", color: "#888", textTransform: "uppercase" }}>Location</span>
                <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#444" }}>
                  {formData.address}, {formData.city}, {formData.state} {formData.postalCode}
                </p>
              </div>

              <div>
                <span style={{ fontSize: "12px", color: "#888", textTransform: "uppercase" }}>Amenities ({formData.amenities.length})</span>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px" }}>
                  {formData.amenities.map((a) => (
                    <span key={a} style={{ fontSize: "12px", padding: "3px 8px", background: "#eee", borderRadius: "4px" }}>
                      {a}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <span style={{ fontSize: "12px", color: "#888", textTransform: "uppercase" }}>Photos ({formData.images.length})</span>
                <div style={{ display: "flex", gap: "8px", marginTop: "6px", overflowX: "auto" }}>
                  {formData.images.map((img, i) => (
                    <img key={i} src={img} alt="" style={{ width: "80px", height: "55px", objectFit: "cover", borderRadius: "4px" }} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #f0ede4", paddingTop: "20px", marginTop: "30px" }}>
          {step > 1 ? (
            <button
              type="button"
              className="platform-button platform-button-secondary"
              onClick={handleBack}
              disabled={submitting}
            >
              ← Back
            </button>
          ) : (
            <div />
          )}

          {step < 7 ? (
            <button
              type="button"
              className="platform-button platform-button-primary"
              onClick={handleNext}
            >
              Next step →
            </button>
          ) : (
            <button
              type="submit"
              className="platform-button platform-button-primary"
              disabled={submitting}
            >
              {submitting ? "Submitting property…" : "Submit listing for review"} <span aria-hidden="true">↗</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
