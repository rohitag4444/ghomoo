"use client";

import { useState, useSyncExternalStore } from "react";
import { demoGuideApplicationService } from "@/src/services/demoGuideApplication.service";
import type { GuideApplication } from "@/src/types/models";

interface FormValues { fullName: string; email: string; phone: string; location: string; languages: string; expertise: string; experienceYears: string; bio: string; supportingInformation: string; profileImageName: string }
const initialValues: FormValues = { fullName: "", email: "", phone: "", location: "", languages: "", expertise: "", experienceYears: "", bio: "", supportingInformation: "", profileImageName: "" };

function subscribe(callback: () => void) { window.addEventListener("ghoomo-demo-data-change", callback); return () => window.removeEventListener("ghoomo-demo-data-change", callback); }

export default function BecomeGuideForm() {
  const existing = useSyncExternalStore(subscribe, () => demoGuideApplicationService.get(), () => null);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [localSubmitted, setLocalSubmitted] = useState<GuideApplication | null>(null);
  const [editing, setEditing] = useState(false);
  const submitted = editing ? null : localSubmitted ?? existing;

  function update(field: keyof FormValues, value: string) { setValues((current) => ({ ...current, [field]: value })); if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined })); }

  function validate() {
    const next: Partial<Record<keyof FormValues, string>> = {};
    if (values.fullName.trim().length < 2) next.fullName = "Please enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(values.email)) next.email = "Enter a valid email address.";
    if (values.phone.trim().length < 7) next.phone = "Enter a phone number we can reach you on.";
    if (!values.location.trim()) next.location = "Tell us where you guide.";
    if (!values.languages.trim()) next.languages = "Add at least one language.";
    if (!values.expertise.trim()) next.expertise = "Add at least one area of expertise.";
    if (!values.experienceYears || Number(values.experienceYears) < 0 || Number(values.experienceYears) > 80) next.experienceYears = "Use a number from 0 to 80.";
    if (values.bio.trim().length < 40) next.bio = "Tell travellers a little more (at least 40 characters).";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!validate()) return; setSubmitting(true); window.setTimeout(() => { const application = demoGuideApplicationService.submit({ fullName: values.fullName.trim(), email: values.email.trim(), phone: values.phone.trim(), location: values.location.trim(), languages: values.languages.split(",").map((item) => item.trim()).filter(Boolean), expertise: values.expertise.split(",").map((item) => item.trim()).filter(Boolean), experienceYears: Number(values.experienceYears), bio: values.bio.trim(), profileImageName: values.profileImageName || undefined, supportingInformation: values.supportingInformation.trim() }); setLocalSubmitted(application); setEditing(false); setSubmitting(false); }, 650); }

  if (submitted) return <section className="guide-application-success" aria-live="polite"><span className="success-mark" aria-hidden="true">✓</span><span className="platform-eyebrow">Application received</span><h2>Your story is now in our inbox.</h2><p>Thanks, {submitted.fullName.split(" ")[0]}. Your demo application is marked <strong>under review</strong>. It is not an approval or a live guide account yet.</p><div className="application-status-card"><span>Application status</span><strong>Under review</strong><small>Submitted {new Date(submitted.submittedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</small></div><button className="platform-button platform-button-secondary" type="button" onClick={() => { setEditing(true); setLocalSubmitted(null); }}>Edit application</button></section>;

  return <form className="guide-application-form" onSubmit={submit} noValidate><div className="guide-form-section"><span className="platform-eyebrow">01 · Your details</span><h2>Tell us who you are.</h2><div className="form-grid-two"><Field id="guide-full-name" label="Full name" value={values.fullName} onChange={(value) => update("fullName", value)} error={errors.fullName} required /><Field id="guide-email" label="Email address" type="email" value={values.email} onChange={(value) => update("email", value)} error={errors.email} required /><Field id="guide-phone" label="Phone number" value={values.phone} onChange={(value) => update("phone", value)} error={errors.phone} required /><Field id="guide-location" label="City and state" value={values.location} onChange={(value) => update("location", value)} error={errors.location} required /></div></div><div className="guide-form-section"><span className="platform-eyebrow">02 · Your point of view</span><h2>What would you share?</h2><div className="form-grid-two"><Field id="guide-languages" label="Languages spoken" hint="Separate languages with commas" value={values.languages} onChange={(value) => update("languages", value)} error={errors.languages} required /><Field id="guide-expertise" label="Areas of expertise" hint="Food, history, trekking..." value={values.expertise} onChange={(value) => update("expertise", value)} error={errors.expertise} required /><Field id="guide-years" label="Years of experience" type="number" value={values.experienceYears} onChange={(value) => update("experienceYears", value)} error={errors.experienceYears} required /></div><label className="platform-field-label form-field-full" htmlFor="guide-bio">Short biography<textarea id="guide-bio" rows={6} value={values.bio} onChange={(event) => update("bio", event.target.value)} placeholder="What should a traveller know about the way you see your home?" />{errors.bio ? <span className="field-error">{errors.bio}</span> : null}</label></div><div className="guide-form-section"><span className="platform-eyebrow">03 · Supporting details</span><h2>Help us understand your work.</h2><label className="platform-field-label form-field-full" htmlFor="guide-supporting">Relevant supporting information<textarea id="guide-supporting" rows={5} value={values.supportingInformation} onChange={(event) => update("supportingInformation", event.target.value)} placeholder="Links, certifications, or anything else you would like us to know (optional)" /></label><label className="file-upload-field" htmlFor="guide-profile-image"><span className="file-upload-icon" aria-hidden="true">↑</span><strong>Upload a profile image</strong><span>{values.profileImageName || "JPG or PNG · optional for this demo"}</span><input id="guide-profile-image" type="file" accept="image/png,image/jpeg" onChange={(event) => update("profileImageName", event.target.files?.[0]?.name ?? "")} /></label></div><div className="guide-form-submit"><p>Demo application only. A backend review process will be required before a guide account is approved.</p><button className="platform-button platform-button-primary" type="submit" disabled={submitting}>{submitting ? "Sending application…" : "Submit application"} <span aria-hidden="true">↗</span></button></div></form>;
}

function Field({ id, label, hint, type = "text", value, onChange, error, required }: { id: string; label: string; hint?: string; type?: string; value: string; onChange: (value: string) => void; error?: string; required?: boolean }) { return <label className="platform-field-label" htmlFor={id}>{label}{required ? <span aria-hidden="true"> *</span> : null}{hint ? <small>{hint}</small> : null}<input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} />{error ? <span className="field-error">{error}</span> : null}</label>; }
