"use client";

import { useEffect } from "react";

export default function ConfirmDialog({ title, description, confirmLabel = "Confirm", onConfirm, onCancel, destructive = false }: { title: string; description: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void; destructive?: boolean }) {
  useEffect(() => { const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onCancel(); }; window.addEventListener("keydown", onKeyDown); return () => window.removeEventListener("keydown", onKeyDown); }, [onCancel]);
  return <div className="confirm-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}><div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title"><span className="platform-eyebrow">Please confirm</span><h2 id="confirm-dialog-title">{title}</h2><p>{description}</p><div className="confirm-dialog-actions"><button className="platform-button platform-button-secondary" type="button" onClick={onCancel}>Keep it</button><button className={`platform-button ${destructive ? "platform-button-danger" : "platform-button-primary"}`} type="button" onClick={onConfirm}>{confirmLabel}</button></div></div></div>;
}
