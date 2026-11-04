"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/src/context/AuthContext";
import {
  guideService,
  type GuideApplicationRecord,
} from "@/src/services/guide.service";
import { ApiError } from "@/src/services/api/client";

const ACCOUNT_ROLES = new Set(["traveller", "traveler", "guide", "admin", "owner"]);

export function isAccountRole(value: unknown): boolean {
  if (typeof value !== "string") return false;
  return ACCOUNT_ROLES.has(value.trim().toLowerCase());
}

export function extractValidPersonName(
  mongoUserName?: string | null,
  firebaseDisplayName?: string | null,
): string {
  if (
    typeof mongoUserName === "string" &&
    mongoUserName.trim().length >= 2 &&
    !isAccountRole(mongoUserName)
  ) {
    return mongoUserName.trim();
  }

  if (
    typeof firebaseDisplayName === "string" &&
    firebaseDisplayName.trim().length >= 2 &&
    !isAccountRole(firebaseDisplayName)
  ) {
    return firebaseDisplayName.trim();
  }

  return "";
}

interface FormValues {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  languages: string;
  expertise: string;
  experienceYears: string;
  bio: string;
  supportingInformation: string;
  profileImageName: string;
}

const emptyValues: FormValues = {
  fullName: "",
  email: "",
  phone: "",
  location: "",
  languages: "",
  expertise: "",
  experienceYears: "",
  bio: "",
  supportingInformation: "",
  profileImageName: "",
};

export default function BecomeGuideForm() {
  const { session, loading: authLoading } = useAuth();
  const [existingApplication, setExistingApplication] =
    useState<GuideApplicationRecord | null>(null);
  const [loadingApp, setLoadingApp] = useState(true);
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [customFullName, setCustomFullName] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const initialName = extractValidPersonName(
    session?.user?.name,
    session?.firebaseUser?.displayName,
  );
  const effectiveFullName = customFullName !== null ? customFullName : initialName;

  useEffect(() => {
    if (authLoading) return;

    if (!session) {
      const timer = window.setTimeout(() => setLoadingApp(false), 0);
      return () => window.clearTimeout(timer);
    }

    let isMounted = true;

    guideService
      .currentApplication()
      .then((res) => {
        if (isMounted) {
          setExistingApplication(res.application);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          if (err instanceof ApiError && err.status === 404) {
            setExistingApplication(null);
          } else {
            console.error("Failed to fetch guide application status:", err);
          }
        }
      })
      .finally(() => {
        if (isMounted) setLoadingApp(false);
      });

    return () => {
      isMounted = false;
    };
  }, [session, authLoading]);

  const displayedEmail = session?.user.email || session?.firebaseUser?.email || values.email || "";

  function update(field: keyof FormValues, value: string) {
    if (field === "fullName") {
      setCustomFullName(value);
    } else {
      setValues((current) => ({ ...current, [field]: value }));
    }
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
    if (submitError) setSubmitError(null);
  }

  function validate() {
    const next: Partial<Record<keyof FormValues, string>> = {};
    const trimmedFullName = effectiveFullName.trim();
    if (!trimmedFullName) {
      next.fullName = "Please enter your full name.";
    } else if (trimmedFullName.length < 2) {
      next.fullName = "Full name must be at least 2 characters.";
    } else if (trimmedFullName.length > 100) {
      next.fullName = "Full name cannot exceed 100 characters.";
    } else if (isAccountRole(trimmedFullName)) {
      next.fullName = "Please enter your real full name, not an account role.";
    }
    if (values.phone.trim().length < 7) {
      next.phone = "Enter a phone number we can reach you on.";
    }
    if (!values.location.trim()) {
      next.location = "Tell us where you guide.";
    }
    const parsedLanguages = values.languages
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parsedLanguages.length === 0) {
      next.languages = "Add at least one language.";
    }
    const parsedExpertise = values.expertise
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parsedExpertise.length === 0) {
      next.expertise = "Add at least one area of expertise.";
    }
    if (
      !values.experienceYears ||
      Number(values.experienceYears) < 0 ||
      Number(values.experienceYears) > 80
    ) {
      next.experienceYears = "Use a number from 0 to 80.";
    }
    if (values.bio.trim().length < 40) {
      next.bio = "Tell travellers a little more (at least 40 characters).";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    if (!session) {
      setSubmitError("Please sign in before submitting your application.");
      return;
    }

    if (!validate()) return;

    setSubmitting(true);
    try {
      const response = await guideService.apply({
        fullName: effectiveFullName.trim(),
        phone: values.phone.trim(),
        location: values.location.trim(),
        languages: values.languages
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        expertise: values.expertise
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        experienceYears: Number(values.experienceYears),
        bio: values.bio.trim(),
        supportingInformation: values.supportingInformation.trim(),
      });

      setExistingApplication(response.application);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setSubmitError("An application has already been submitted for this account.");
          try {
            const existing = await guideService.currentApplication();
            setExistingApplication(existing.application);
          } catch {
            // retain error message
          }
        } else {
          setSubmitError(err.message || "Failed to submit application.");
        }
      } else {
        setSubmitError(
          err instanceof Error ? err.message : "An unexpected error occurred."
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  // 1. Loading state
  if (authLoading || loadingApp) {
    return (
      <section className="guide-application-form" style={{ minHeight: "360px", display: "grid", placeItems: "center" }} aria-live="polite">
        <p style={{ color: "var(--platform-muted)", fontSize: "14px" }}>
          Checking your guide application status…
        </p>
      </section>
    );
  }

  // 2. Logged-out state
  if (!session) {
    return (
      <section className="guide-application-form" aria-live="polite">
        <div className="guide-form-section">
          <span className="platform-eyebrow">Authentication required</span>
          <h2>Ready to share your city?</h2>
          <p style={{ color: "var(--platform-muted)", fontSize: "14px", lineHeight: "1.8", margin: "14px 0 24px" }}>
            Please sign in or create an account to submit your guide application. Your application will be securely linked to your verified Ghoomo account.
          </p>
          <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
            <Link className="platform-button platform-button-primary" href="/login">
              Sign in to apply <span aria-hidden="true">↗</span>
            </Link>
            <Link className="platform-button platform-button-secondary" href="/signup">
              Create an account <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // 3. Existing application states
  if (existingApplication) {
    const status = existingApplication.verificationStatus;
    const submittedDate = existingApplication.createdAt
      ? new Date(existingApplication.createdAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "Recently";

    if (status === "approved" || session.user.role === "guide") {
      return (
        <section className="guide-application-success" aria-live="polite">
          <span className="success-mark" aria-hidden="true">✓</span>
          <span className="platform-eyebrow">Approved guide</span>
          <h2>You are an approved guide.</h2>
          <p>
            Your guide profile has been verified and approved. You now have full access to guide workspaces and experience creation.
          </p>
          <div className="application-status-card">
            <span>Application status</span>
            <strong style={{ color: "#39745a" }}>Approved</strong>
            <small>Active guide partner</small>
          </div>
          <Link className="platform-button platform-button-primary" href="/guide-dashboard">
            Open guide dashboard <span aria-hidden="true">↗</span>
          </Link>
        </section>
      );
    }

    if (status === "rejected") {
      return (
        <section className="guide-application-success" aria-live="polite">
          <span className="success-mark" style={{ background: "#fdf2f0", color: "#b8483b" }} aria-hidden="true">✕</span>
          <span className="platform-eyebrow">Application status</span>
          <h2>Application not approved.</h2>
          <p>
            Our team reviewed your submission and was unable to approve guide privileges for this account.
          </p>
          {existingApplication.verificationNote ? (
            <div className="application-status-card" style={{ borderColor: "#f3c7c3", background: "#fdf8f7" }}>
              <span>Review note</span>
              <strong style={{ color: "#b8483b", fontWeight: 500, fontSize: "13px" }}>
                {existingApplication.verificationNote}
              </strong>
              <small>Decision recorded on {submittedDate}</small>
            </div>
          ) : (
            <div className="application-status-card" style={{ borderColor: "#f3c7c3", background: "#fdf8f7" }}>
              <span>Status</span>
              <strong style={{ color: "#b8483b" }}>Rejected</strong>
              <small>Decision recorded on {submittedDate}</small>
            </div>
          )}
          <p style={{ fontSize: "13px", color: "var(--platform-muted)", marginTop: "10px" }}>
            Per platform policy, guide applications cannot be resubmitted directly. If you have updated credentials or questions, please contact our support team at <strong>support@ghoomo.com</strong>.
          </p>
        </section>
      );
    }

    // Default: pending ("Under review")
    const candidateName = effectiveFullName.trim();
    const greetingFirstName = candidateName
      ? candidateName.split(" ")[0]
      : "";

    return (
      <section className="guide-application-success" aria-live="polite">
        <span className="success-mark" aria-hidden="true">✓</span>
        <span className="platform-eyebrow">Application received</span>
        <h2>Your story is now with our review team.</h2>
        <p>
          Thanks{greetingFirstName ? `, ${greetingFirstName}` : ""}. Your guide application is currently <strong>under review</strong>. Guide access and tools become available after an administrator verifies your application.
        </p>
        <div className="application-status-card">
          <span>Application status</span>
          <strong style={{ color: "#d97706" }}>Under review</strong>
          <small>Submitted {submittedDate}</small>
        </div>
        <p style={{ fontSize: "13px", color: "var(--platform-muted)" }}>
          Applications are evaluated in the order received. You will be notified once our team finishes review.
        </p>
      </section>
    );
  }

  // 4. Fresh application form
  return (
    <form className="guide-application-form" onSubmit={submit} noValidate>
      {submitError ? (
        <div style={{ padding: "12px 16px", marginBottom: "20px", borderRadius: "4px", background: "#fdf2f0", border: "1px solid #f3c7c3", color: "#b8483b", fontSize: "13px" }} role="alert">
          {submitError}
        </div>
      ) : null}

      <div className="guide-form-section">
        <span className="platform-eyebrow">01 · Your details</span>
        <h2>Tell us who you are.</h2>
        <div className="form-grid-two">
          <Field
            id="guide-full-name"
            label="Full name"
            placeholder="Enter your full name"
            value={effectiveFullName}
            onChange={(value) => update("fullName", value)}
            error={errors.fullName}
            required
          />
          <Field
            id="guide-email"
            label="Email address"
            type="email"
            value={displayedEmail}
            onChange={(value) => update("email", value)}
            error={errors.email}
            required
            readOnly
            hint="Linked to your authenticated account"
          />
          <Field
            id="guide-phone"
            label="Phone number"
            value={values.phone}
            onChange={(value) => update("phone", value)}
            error={errors.phone}
            required
          />
          <Field
            id="guide-location"
            label="City and state"
            placeholder="e.g. Jaipur, Rajasthan"
            value={values.location}
            onChange={(value) => update("location", value)}
            error={errors.location}
            required
          />
        </div>
      </div>

      <div className="guide-form-section">
        <span className="platform-eyebrow">02 · Your point of view</span>
        <h2>What would you share?</h2>
        <div className="form-grid-two">
          <Field
            id="guide-languages"
            label="Languages spoken"
            hint="Separate languages with commas (e.g. Hindi, English)"
            value={values.languages}
            onChange={(value) => update("languages", value)}
            error={errors.languages}
            required
          />
          <Field
            id="guide-expertise"
            label="Areas of expertise"
            hint="Food, history, trekking, architecture..."
            value={values.expertise}
            onChange={(value) => update("expertise", value)}
            error={errors.expertise}
            required
          />
          <Field
            id="guide-years"
            label="Years of experience"
            type="number"
            value={values.experienceYears}
            onChange={(value) => update("experienceYears", value)}
            error={errors.experienceYears}
            required
          />
        </div>
        <label className="platform-field-label form-field-full" htmlFor="guide-bio">
          Short biography <span aria-hidden="true">*</span>
          <textarea
            id="guide-bio"
            rows={6}
            value={values.bio}
            onChange={(event) => update("bio", event.target.value)}
            placeholder="What should a traveller know about the way you see your home? (minimum 40 characters)"
          />
          {errors.bio ? <span className="field-error">{errors.bio}</span> : null}
        </label>
      </div>

      <div className="guide-form-section">
        <span className="platform-eyebrow">03 · Supporting details</span>
        <h2>Help us understand your work.</h2>
        <label className="platform-field-label form-field-full" htmlFor="guide-supporting">
          Relevant supporting information
          <textarea
            id="guide-supporting"
            rows={5}
            value={values.supportingInformation}
            onChange={(event) => update("supportingInformation", event.target.value)}
            placeholder="Links, certifications, or anything else you would like our review team to know (optional)"
          />
        </label>
        <label className="file-upload-field" htmlFor="guide-profile-image">
          <span className="file-upload-icon" aria-hidden="true">↑</span>
          <strong>Profile image attachment</strong>
          <span>
            {values.profileImageName
              ? `Selected: ${values.profileImageName} (File storage will be enabled in a future release)`
              : "JPG or PNG · Note: Direct file upload to cloud storage will be enabled in a future release"}
          </span>
          <input
            id="guide-profile-image"
            type="file"
            accept="image/png,image/jpeg"
            onChange={(event) =>
              update("profileImageName", event.target.files?.[0]?.name ?? "")
            }
          />
        </label>
      </div>

      <div className="guide-form-submit">
        <p>
          Submitted applications are stored directly in MongoDB for administrative review. Guide permissions are granted only upon verification.
        </p>
        <button
          className="platform-button platform-button-primary"
          type="submit"
          disabled={submitting}
        >
          {submitting ? "Submitting application…" : "Submit application"}{" "}
          <span aria-hidden="true">↗</span>
        </button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  type = "text",
  placeholder,
  value,
  onChange,
  error,
  required,
  readOnly,
}: {
  id: string;
  label: string;
  hint?: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  readOnly?: boolean;
}) {
  return (
    <label className="platform-field-label" htmlFor={id}>
      {label}
      {required ? <span aria-hidden="true"> *</span> : null}
      {hint ? <small>{hint}</small> : null}
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        readOnly={readOnly}
        style={readOnly ? { background: "#f8f7f2", cursor: "not-allowed" } : undefined}
      />
      {error ? <span className="field-error">{error}</span> : null}
    </label>
  );
}
