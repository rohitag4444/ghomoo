"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { demoGuideDashboardService } from "@/src/services/demoGuideDashboard.service";
import { mockExperiences } from "@/src/data/experiences";
import type { Experience } from "@/src/types/models";
import { formatPrice } from "@/src/utils/format";

const GUIDE_ID = "guide-aarav";

export default function GuideExperienceManager() {
  const [items, setItems] = useState(() => demoGuideDashboardService.list(GUIDE_ID));
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("1200");
  const [description, setDescription] = useState("");
  const [imageName, setImageName] = useState("");

  function openCreate() {
    setEditingId(null); setTitle(""); setPrice("1200"); setDescription(""); setImageName(""); setShowForm(true);
  }

  function openEdit(experience: Experience) {
    setEditingId(experience.id); setTitle(experience.title); setPrice(String(experience.price)); setDescription(experience.shortDescription); setImageName(""); setShowForm(true);
  }

  function saveExperience(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || description.trim().length < 20) return;
    if (editingId) {
      demoGuideDashboardService.update(editingId, { title: title.trim(), price: Number(price) || 1200, shortDescription: description.trim(), description: description.trim() });
    } else {
      const template = mockExperiences[0];
      const created: Experience = { ...template, id: `demo-guide-experience-${Date.now()}`, slug: `demo-${Date.now()}`, title: title.trim(), price: Number(price) || 1200, shortDescription: description.trim(), description: description.trim(), guideId: GUIDE_ID };
      demoGuideDashboardService.add(created);
    }
    setItems(demoGuideDashboardService.list(GUIDE_ID)); setShowForm(false); setEditingId(null);
  }

  function removeExperience(id: string) { demoGuideDashboardService.remove(id); setItems(demoGuideDashboardService.list(GUIDE_ID)); }

  return <div className="dashboard-view"><div className="dashboard-subheading"><div><span className="platform-eyebrow">What you offer</span><h2>My experiences</h2></div><button className="platform-button platform-button-primary" type="button" onClick={openCreate}>Add experience <span aria-hidden="true">↗</span></button></div>{showForm ? <form className="dashboard-panel guide-experience-form" onSubmit={saveExperience}><span className="platform-eyebrow">{editingId ? "Edit demo experience" : "New demo experience"}</span><h3>{editingId ? "Keep the details true to you." : "Give it a beginning."}</h3><div className="form-grid-two"><label className="platform-field-label" htmlFor="manager-experience-title">Title<input id="manager-experience-title" value={title} onChange={(event) => setTitle(event.target.value)} required /></label><label className="platform-field-label" htmlFor="manager-experience-price">Price per person<input id="manager-experience-price" type="number" min="0" value={price} onChange={(event) => setPrice(event.target.value)} required /></label></div><label className="platform-field-label" htmlFor="manager-experience-description">Short description<textarea id="manager-experience-description" rows={4} value={description} onChange={(event) => setDescription(event.target.value)} minLength={20} required /></label>{!editingId ? <label className="file-upload-field" htmlFor="manager-experience-image"><span className="file-upload-icon" aria-hidden="true">↑</span><strong>Upload cover image</strong><span>{imageName || "JPG or PNG · demo upload UI"}</span><input id="manager-experience-image" type="file" accept="image/png,image/jpeg" onChange={(event) => setImageName(event.target.files?.[0]?.name ?? "")} /></label> : null}<p className="demo-inline-label">Demo service only. Publishing, image storage, and backend validation will be connected later.</p><div className="dashboard-form-actions"><button className="platform-button platform-button-primary" type="submit">{editingId ? "Save changes" : "Save experience"} <span aria-hidden="true">↗</span></button><button className="platform-button platform-button-secondary" type="button" onClick={() => setShowForm(false)}>Cancel</button></div></form> : null}<div className="guide-experience-manager">{items.map((experience) => { const published = demoGuideDashboardService.isPublished(experience.id); return <article className="dashboard-panel guide-experience-row" key={experience.id}><Image src={experience.image} alt="" width={105} height={90} /><div><span className="platform-eyebrow">{experience.category} · {published ? "Published in demo" : "Unpublished draft"}</span><h3>{experience.title}</h3><p>{experience.shortDescription}</p><strong>{formatPrice(experience.price)} / person</strong></div><div className="guide-row-actions"><Link className="platform-text-button" href={`/experiences/${experience.slug}`}>Preview <span aria-hidden="true">↗</span></Link><button className="platform-text-button" type="button" onClick={() => openEdit(experience)}>Edit</button><button className="platform-text-button" type="button" onClick={() => { demoGuideDashboardService.togglePublished(experience.id); setItems(demoGuideDashboardService.list(GUIDE_ID)); }}>{published ? "Unpublish" : "Publish"}</button><button className="platform-text-button" type="button" onClick={() => removeExperience(experience.id)}>Delete</button></div></article>; })}</div></div>;
}
