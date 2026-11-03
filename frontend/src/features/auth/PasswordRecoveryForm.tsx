"use client";

import Link from "next/link";
import { useState } from "react";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!/^\S+@\S+\.\S+$/.test(email)) { setError("Enter a valid email address."); return; } setError(""); setSent(true); }
  if (sent) return <section className="auth-card auth-small-card"><span className="success-mark" aria-hidden="true">✓</span><span className="platform-eyebrow">Check your inbox</span><h1>Reset link requested.</h1><p>In the real product, a secure reset link would be sent to <strong>{email}</strong>. This demo does not send email.</p><Link className="platform-button platform-button-secondary" href="/reset-password">Continue to demo reset <span aria-hidden="true">↗</span></Link></section>;
  return <section className="auth-card auth-small-card"><div className="auth-card-heading"><span className="platform-eyebrow">A fresh start</span><h1>Forgot your password?</h1><p>Enter your email and we&apos;ll prepare the next step. Demo mode does not send a real email.</p></div><form className="auth-form" onSubmit={submit} noValidate><label className="platform-field-label" htmlFor="forgot-email">Email address<input id="forgot-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></label>{error ? <p className="form-error" role="alert">{error}</p> : null}<button className="platform-button platform-button-primary auth-submit" type="submit">Request reset link <span aria-hidden="true">↗</span></button></form><div className="auth-card-links"><Link href="/login">Back to sign in</Link></div></section>;
}

export function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState("");
  function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (password.length < 8) { setError("Use at least 8 characters."); return; } if (password !== confirm) { setError("Passwords do not match."); return; } setError(""); setComplete(true); }
  if (complete) return <section className="auth-card auth-small-card"><span className="success-mark" aria-hidden="true">✓</span><span className="platform-eyebrow">Demo reset complete</span><h1>Your password is updated.</h1><p>No password is stored by the demo session. In production this action will call the backend auth provider.</p><Link className="platform-button platform-button-primary" href="/login">Return to sign in <span aria-hidden="true">↗</span></Link></section>;
  return <section className="auth-card auth-small-card"><div className="auth-card-heading"><span className="platform-eyebrow">Choose a new one</span><h1>Reset your password.</h1><p>Use this demo form to preview the recovery experience.</p></div><form className="auth-form" onSubmit={submit} noValidate><label className="platform-field-label" htmlFor="reset-password">New password<input id="reset-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label><label className="platform-field-label" htmlFor="reset-confirm">Confirm password<input id="reset-confirm" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} /></label>{error ? <p className="form-error" role="alert">{error}</p> : null}<button className="platform-button platform-button-primary auth-submit" type="submit">Update password <span aria-hidden="true">↗</span></button></form></section>;
}
