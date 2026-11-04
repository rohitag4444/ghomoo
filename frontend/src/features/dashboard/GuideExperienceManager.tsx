"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/src/context/AuthContext";
import {
  getMyExperiences,
  createExperience,
  updateExperience,
  deleteExperience,
  type ExperienceApiRecord,
} from "@/src/services/experience.service";
import { formatPrice } from "@/src/utils/format";
import EmptyState from "@/src/components/common/EmptyState";

const DEFAULT_EXPERIENCE_IMAGE =
  "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=700&q=85";

export default function GuideExperienceManager() {
  const { session, loading: authLoading } = useAuth();
  const [items, setItems] = useState<ExperienceApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("1200");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ExperienceApiRecord["category"]>("guided-tour");
  const [meetingPoint, setMeetingPoint] = useState("");

  const loadExperiences = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getMyExperiences();
      setItems(res.data || []);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to load your experiences.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (session?.user.role === "guide") {
      const timer = window.setTimeout(() => {
        void loadExperiences();
      }, 0);
      return () => window.clearTimeout(timer);
    } else {
      const timer = window.setTimeout(() => {
        setLoading(false);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [session, authLoading, loadExperiences]);

  function openCreate() {
    setEditingId(null);
    setTitle("");
    setPrice("1200");
    setDescription("");
    setCategory("guided-tour");
    setMeetingPoint("");
    setActionError(null);
    setShowForm(true);
  }

  function openEdit(experience: ExperienceApiRecord) {
    setEditingId(experience._id);
    setTitle(experience.title);
    setPrice(String(experience.price));
    setDescription(experience.description || experience.shortDescription);
    setCategory(experience.category || "guided-tour");
    setMeetingPoint(experience.meetingPoint || "");
    setActionError(null);
    setShowForm(true);
  }

  async function saveExperience(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || description.trim().length < 20) {
      setActionError("Please provide a title and at least 20 characters for description.");
      return;
    }

    setSubmitting(true);
    setActionError(null);

    try {
      if (editingId) {
        await updateExperience(editingId, {
          title: title.trim(),
          price: Number(price) || 1200,
          shortDescription: description.trim().slice(0, 280),
          description: description.trim(),
          category,
          meetingPoint: meetingPoint.trim(),
        });
      } else {
        await createExperience({
          title: title.trim(),
          price: Number(price) || 1200,
          shortDescription: description.trim().slice(0, 280),
          description: description.trim(),
          category,
          meetingPoint: meetingPoint.trim(),
          images: [DEFAULT_EXPERIENCE_IMAGE],
        });
      }

      await loadExperiences();
      setShowForm(false);
      setEditingId(null);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to save experience.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function togglePublishStatus(experience: ExperienceApiRecord) {
    try {
      await updateExperience(experience._id, {
        isActive: !experience.isActive,
      });
      await loadExperiences();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update experience status.",
      );
    }
  }

  async function removeExperience(id: string) {
    if (!window.confirm("Are you sure you want to delete this experience?")) return;
    try {
      await deleteExperience(id);
      await loadExperiences();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete experience.",
      );
    }
  }

  return (
    <div className="dashboard-view">
      <div className="dashboard-subheading">
        <div>
          <span className="platform-eyebrow">What you offer</span>
          <h2>My experiences</h2>
        </div>
        <button
          className="platform-button platform-button-primary"
          type="button"
          onClick={showForm ? () => setShowForm(false) : openCreate}
        >
          {showForm ? "Close form" : "Add experience"}{" "}
          <span aria-hidden="true">{showForm ? "×" : "↗"}</span>
        </button>
      </div>

      {actionError ? (
        <div className="form-error" role="alert" style={{ marginBottom: "1rem" }}>
          {actionError}
        </div>
      ) : null}

      {showForm ? (
        <form className="dashboard-panel guide-experience-form" onSubmit={saveExperience}>
          <span className="platform-eyebrow">
            {editingId ? "Edit experience" : "New experience"}
          </span>
          <h3>
            {editingId ? "Keep the details true to you." : "Give it a beginning."}
          </h3>

          <div className="form-grid-two">
            <label className="platform-field-label" htmlFor="manager-experience-title">
              Title
              <input
                id="manager-experience-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                disabled={submitting}
              />
            </label>
            <label className="platform-field-label" htmlFor="manager-experience-price">
              Price per person (₹)
              <input
                id="manager-experience-price"
                type="number"
                min="0"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                required
                disabled={submitting}
              />
            </label>
          </div>

          <div className="form-grid-two">
            <label className="platform-field-label" htmlFor="manager-experience-category">
              Category
              <select
                id="manager-experience-category"
                value={category}
                onChange={(event) => setCategory(event.target.value as ExperienceApiRecord["category"])}
                disabled={submitting}
                className="platform-select"
              >
                <option value="guided-tour">Guided tour</option>
                <option value="heritage">Heritage</option>
                <option value="culture">Culture</option>
                <option value="food">Food</option>
                <option value="adventure">Adventure</option>
                <option value="nature">Nature</option>
                <option value="workshop">Workshop</option>
                <option value="nightlife">Nightlife</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="platform-field-label" htmlFor="manager-experience-meeting">
              Meeting point
              <input
                id="manager-experience-meeting"
                value={meetingPoint}
                onChange={(event) => setMeetingPoint(event.target.value)}
                placeholder="e.g. Hawa Mahal East Gate"
                disabled={submitting}
              />
            </label>
          </div>

          <label className="platform-field-label" htmlFor="manager-experience-description">
            Description
            <textarea
              id="manager-experience-description"
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              minLength={20}
              required
              disabled={submitting}
            />
          </label>

          <div className="dashboard-form-actions">
            <button
              className="platform-button platform-button-primary"
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? "Saving…"
                : editingId
                  ? "Save changes"
                  : "Save experience"}{" "}
              <span aria-hidden="true">↗</span>
            </button>
            <button
              className="platform-button platform-button-secondary"
              type="button"
              onClick={() => setShowForm(false)}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {loading ? (
        <div className="dashboard-panel" style={{ textAlign: "center", padding: "2rem" }}>
          <p>Loading your experiences from backend…</p>
        </div>
      ) : error ? (
        <div className="dashboard-panel" style={{ textAlign: "center", padding: "2rem" }}>
          <p>{error}</p>
          <button
            className="platform-button platform-button-secondary"
            type="button"
            onClick={() => void loadExperiences()}
            style={{ marginTop: "1rem" }}
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No experiences yet"
          description="Create your first authentic local experience for travellers to discover."
        />
      ) : (
        <div className="guide-experience-manager">
          {items.map((experience) => {
            const imageSrc =
              experience.images && experience.images.length > 0
                ? experience.images[0]
                : DEFAULT_EXPERIENCE_IMAGE;

            return (
              <article className="dashboard-panel guide-experience-row" key={experience._id}>
                <Image
                  src={imageSrc}
                  alt={experience.title}
                  width={105}
                  height={90}
                  style={{ objectFit: "cover" }}
                />
                <div>
                  <span className="platform-eyebrow">
                    {experience.category} ·{" "}
                    {experience.isActive ? "Published" : "Draft (Unpublished)"}
                  </span>
                  <h3>{experience.title}</h3>
                  <p>{experience.shortDescription}</p>
                  <strong>{formatPrice(experience.price)} / person</strong>
                </div>
                <div className="guide-row-actions">
                  <Link
                    className="platform-text-button"
                    href={`/experiences/${experience.slug}`}
                  >
                    Preview <span aria-hidden="true">↗</span>
                  </Link>
                  <button
                    className="platform-text-button"
                    type="button"
                    onClick={() => openEdit(experience)}
                  >
                    Edit
                  </button>
                  <button
                    className="platform-text-button"
                    type="button"
                    onClick={() => void togglePublishStatus(experience)}
                  >
                    {experience.isActive ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    className="platform-text-button"
                    type="button"
                    onClick={() => void removeExperience(experience._id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
