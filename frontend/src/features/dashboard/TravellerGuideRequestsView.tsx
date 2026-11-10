"use client";

import { useEffect, useState, useTransition } from "react";
import { useAuth } from "@/src/context/AuthContext";
import {
  guideRequestService,
  type GuideRequestItem,
  type CreateGuideRequestInput,
} from "@/src/services/guideRequest.service";
import ConfirmDialog from "@/src/components/common/ConfirmDialog";
import EmptyState from "@/src/components/common/EmptyState";
import { ApiError } from "@/src/services/api/client";

export default function TravellerGuideRequestsView() {
  const { session } = useAuth();
  const [requests, setRequests] = useState<GuideRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<"all" | "open" | "accepted" | "cancelled">("all");
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Form fields
  const [formData, setFormData] = useState<CreateGuideRequestInput>({
    destination: "",
    preferredDate: "",
    duration: "Full day (8 hours)",
    travellersCount: 1,
    language: "English, Hindi",
    interests: [],
    budget: undefined,
    additionalRequirements: "",
  });
  const [interestInput, setInterestInput] = useState("");

  const [, startTransition] = useTransition();

  const loadRequests = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await guideRequestService.getMyRequests();
      setRequests(res.data || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load guide requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) {
      startTransition(() => {
        void loadRequests();
      });
    }
  }, [session]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!formData.destination.trim()) {
      setFormError("Please enter your destination.");
      return;
    }
    if (!formData.preferredDate) {
      setFormError("Please select a preferred date.");
      return;
    }
    if (!formData.duration.trim()) {
      setFormError("Please specify trip duration.");
      return;
    }
    if (!formData.language.trim()) {
      setFormError("Please enter preferred language(s).");
      return;
    }

    setSubmitting(true);
    try {
      const interestsArray = interestInput
        .split(",")
        .map((i) => i.trim())
        .filter(Boolean);

      const res = await guideRequestService.create({
        ...formData,
        interests: interestsArray,
        budget: formData.budget ? Number(formData.budget) : null,
      });

      setFormSuccess("Your guide request has been posted! Local guides will be able to review and accept it.");
      setRequests((prev) => [res.data, ...prev]);
      setShowForm(false);
      setFormData({
        destination: "",
        preferredDate: "",
        duration: "Full day (8 hours)",
        travellersCount: 1,
        language: "English, Hindi",
        interests: [],
        budget: undefined,
        additionalRequirements: "",
      });
      setInterestInput("");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to post guide request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelId) return;
    try {
      const res = await guideRequestService.cancel(cancelId);
      setRequests((prev) =>
        prev.map((req) => (req._id === cancelId ? res.data : req))
      );
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed to cancel guide request.");
    } finally {
      setCancelId(null);
    }
  };

  const filtered =
    filter === "all"
      ? requests
      : requests.filter((req) => req.status === filter);

  return (
    <div className="dashboard-view">
      <div className="dashboard-subheading">
        <div>
          <span className="platform-eyebrow">Personalized Exploration</span>
          <h2>Custom guide requests</h2>
          <p>Request an approved local guide for custom itineraries, walks, or private excursions.</p>
        </div>
        <button
          className="platform-button platform-button-primary"
          type="button"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? "Close request form" : "Request a local guide"}{" "}
          <span aria-hidden="true">{showForm ? "✕" : "+"}</span>
        </button>
      </div>

      {formSuccess ? (
        <div className="dashboard-review-success" role="status" style={{ marginBottom: "20px" }}>
          <span aria-hidden="true">✓</span>
          <div>
            <strong>Request posted!</strong>
            <p>{formSuccess}</p>
          </div>
        </div>
      ) : null}

      {showForm ? (
        <form className="dashboard-panel" onSubmit={handleCreateSubmit} style={{ marginBottom: "28px" }}>
          <div className="dashboard-panel-heading">
            <div>
              <span className="platform-eyebrow">Direct host connection</span>
              <h3>New guide request</h3>
            </div>
          </div>

          {formError ? (
            <div
              style={{
                padding: "12px 16px",
                background: "#fdf2f0",
                border: "1px solid #f3c7c3",
                color: "#b8483b",
                borderRadius: "4px",
                marginBottom: "16px",
                fontSize: "14px",
              }}
              role="alert"
            >
              {formError}
            </div>
          ) : null}

          <div className="form-grid-two">
            <label className="platform-field-label" htmlFor="request-dest">
              Destination *
              <input
                id="request-dest"
                placeholder="e.g. Varanasi, Uttar Pradesh"
                value={formData.destination}
                onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                required
              />
            </label>

            <label className="platform-field-label" htmlFor="request-date">
              Preferred Date *
              <input
                id="request-date"
                type="date"
                value={formData.preferredDate}
                onChange={(e) => setFormData({ ...formData, preferredDate: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="form-grid-two">
            <label className="platform-field-label" htmlFor="request-duration">
              Duration *
              <select
                id="request-duration"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
              >
                <option value="Half day (4 hours)">Half day (4 hours)</option>
                <option value="Full day (8 hours)">Full day (8 hours)</option>
                <option value="2 days">2 days</option>
                <option value="3+ days custom">3+ days custom</option>
              </select>
            </label>

            <label className="platform-field-label" htmlFor="request-travellers">
              Number of travellers *
              <input
                id="request-travellers"
                type="number"
                min={1}
                max={25}
                value={formData.travellersCount}
                onChange={(e) => setFormData({ ...formData, travellersCount: parseInt(e.target.value, 10) || 1 })}
                required
              />
            </label>
          </div>

          <div className="form-grid-two">
            <label className="platform-field-label" htmlFor="request-lang">
              Languages needed *
              <input
                id="request-lang"
                placeholder="e.g. English, Hindi, Bengali"
                value={formData.language}
                onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                required
              />
            </label>

            <label className="platform-field-label" htmlFor="request-budget">
              Budget (₹, optional)
              <input
                id="request-budget"
                type="number"
                placeholder="e.g. 3500"
                min={0}
                value={formData.budget ?? ""}
                onChange={(e) => setFormData({ ...formData, budget: e.target.value ? Number(e.target.value) : undefined })}
              />
            </label>
          </div>

          <label className="platform-field-label" htmlFor="request-interests">
            Interests & themes (comma separated)
            <input
              id="request-interests"
              placeholder="e.g. Ghats, street food, heritage photography, temples"
              value={interestInput}
              onChange={(e) => setInterestInput(e.target.value)}
            />
          </label>

          <label className="platform-field-label" htmlFor="request-requirements">
            Special requirements or notes
            <textarea
              id="request-requirements"
              rows={3}
              placeholder="Tell guides about your schedule, pace, or specific sights you want to see."
              value={formData.additionalRequirements}
              onChange={(e) => setFormData({ ...formData, additionalRequirements: e.target.value })}
            />
          </label>

          <div className="dashboard-form-actions">
            <button
              className="platform-button platform-button-primary"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Posting request…" : "Post guide request"}{" "}
              <span aria-hidden="true">↗</span>
            </button>
            <button
              className="platform-button platform-button-secondary"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <div className="dashboard-tabs" role="tablist" aria-label="Request filters">
        {(["all", "open", "accepted", "cancelled"] as const).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={filter === item}
            className={filter === item ? "dashboard-tab-active" : ""}
            onClick={() => setFilter(item)}
          >
            {item.charAt(0).toUpperCase() + item.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: "40px", textAlign: "center", color: "#666" }}>
          Loading your guide requests…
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
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No guide requests in this view"
          description="Looking for an authentic local guide? Post a custom request to get matched."
          actionLabel="Post a request"
          onAction={() => setShowForm(true)}
        />
      ) : (
        <div className="booking-list">
          {filtered.map((req) => {
            const dateStr = new Date(req.preferredDate).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            });
            const isAccepted = req.status === "accepted";
            const isOpen = req.status === "open";
            const guide = req.acceptedGuideId;

            return (
              <article className="booking-row" key={req._id}>
                <div className="booking-row-date">
                  <strong>
                    {new Date(req.preferredDate).toLocaleDateString("en-IN", {
                      day: "2-digit",
                    })}
                  </strong>
                  <span>
                    {new Date(req.preferredDate).toLocaleDateString("en-IN", {
                      month: "short",
                    })}
                  </span>
                </div>

                <div className="booking-row-main">
                  <div>
                    <span className="platform-eyebrow">
                      {req.status === "open"
                        ? "Open for guides"
                        : req.status === "accepted"
                          ? "✓ Matched with Guide"
                          : req.status === "cancelled"
                            ? "Cancelled"
                            : req.status}
                    </span>
                    <h3>{req.destination}</h3>
                    <p>
                      {dateStr} · {req.duration} · {req.travellersCount} traveller
                      {req.travellersCount === 1 ? "" : "s"} · Language: {req.language}
                    </p>
                    {req.interests && req.interests.length > 0 ? (
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px" }}>
                        {req.interests.map((tag) => (
                          <span
                            key={tag}
                            style={{
                              fontSize: "12px",
                              padding: "2px 8px",
                              background: "#f0f0f0",
                              borderRadius: "12px",
                              color: "#555",
                            }}
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    {isAccepted && guide ? (
                      <div
                        style={{
                          marginTop: "12px",
                          padding: "10px 14px",
                          background: "#f2faf4",
                          border: "1px solid #cfe3d4",
                          borderRadius: "4px",
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                        }}
                      >
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "50%",
                            background: "#e86227",
                            color: "#fff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 600,
                          }}
                        >
                          {guide.name ? guide.name.charAt(0) : "G"}
                        </div>
                        <div>
                          <strong style={{ display: "block", color: "#1c402e", fontSize: "14px" }}>
                            Assigned Guide: {guide.name}
                          </strong>
                          <span style={{ fontSize: "12px", color: "#275e46" }}>
                            Contact: {guide.email}
                          </span>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <strong className="booking-row-total">
                    {req.budget ? `₹${req.budget.toLocaleString("en-IN")}` : "Flexible budget"}
                  </strong>
                </div>

                {isOpen ? (
                  <button
                    className="platform-text-button booking-cancel-button"
                    type="button"
                    onClick={() => setCancelId(req._id)}
                  >
                    Cancel request
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {cancelId ? (
        <ConfirmDialog
          title="Cancel this guide request?"
          description="Are you sure you want to cancel this request? Local guides will no longer be able to accept it."
          confirmLabel="Cancel request"
          destructive
          onConfirm={() => void handleCancel()}
          onCancel={() => setCancelId(null)}
        />
      ) : null}
    </div>
  );
}
