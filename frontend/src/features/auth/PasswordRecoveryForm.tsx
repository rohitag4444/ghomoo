"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { firebaseAuthService, getAuthErrorMessage } from "@/src/services/firebase-auth.service";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await firebaseAuthService.sendPasswordReset(email.trim());
      setSent(true);
    } catch (authError: unknown) {
      setError(getAuthErrorMessage(authError));
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return <section className="auth-card auth-small-card"><span className="success-mark" aria-hidden="true">✓</span><span className="platform-eyebrow">Check your inbox</span><h1>Reset link requested.</h1><p>A secure password reset link was sent to <strong>{email}</strong>.</p><Link className="platform-button platform-button-secondary" href="/login">Return to sign in <span aria-hidden="true">↗</span></Link></section>;
  }

  return <section className="auth-card auth-small-card"><div className="auth-card-heading"><span className="platform-eyebrow">A fresh start</span><h1>Forgot your password?</h1><p>Enter your email and we&apos;ll send a secure Firebase reset link.</p></div><form className="auth-form" onSubmit={submit} noValidate><label className="platform-field-label" htmlFor="forgot-email">Email address<input id="forgot-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></label>{error ? <p className="form-error" role="alert">{error}</p> : null}<button className="platform-button platform-button-primary auth-submit" type="submit" disabled={submitting}>{submitting ? "Sending reset link…" : "Request reset link"} <span aria-hidden="true">↗</span></button></form><div className="auth-card-links"><Link href="/login">Back to sign in</Link></div></section>;
}

export function ResetPasswordForm() {
  const [code, setCode] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [complete, setComplete] = useState(false);
  const [checkingCode, setCheckingCode] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const resetCode = new URLSearchParams(window.location.search).get("oobCode");
    if (!resetCode) {
      queueMicrotask(() => {
        setError("Open this page from the password reset link in your email.");
        setCheckingCode(false);
      });
      return;
    }

    void firebaseAuthService
      .verifyPasswordResetCode(resetCode)
      .then((resetEmail) => {
        setCode(resetCode);
        setEmail(resetEmail);
      })
      .catch((authError: unknown) => setError(getAuthErrorMessage(authError)))
      .finally(() => setCheckingCode(false));
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!code) return;
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await firebaseAuthService.confirmPasswordReset(code, password);
      setComplete(true);
    } catch (authError: unknown) {
      setError(getAuthErrorMessage(authError));
    } finally {
      setSubmitting(false);
    }
  }

  if (complete) return <section className="auth-card auth-small-card"><span className="success-mark" aria-hidden="true">✓</span><span className="platform-eyebrow">Password updated</span><h1>Your password is updated.</h1><p>You can now sign in securely with your new password.</p><Link className="platform-button platform-button-primary" href="/login">Return to sign in <span aria-hidden="true">↗</span></Link></section>;
  if (checkingCode) return <section className="auth-card auth-small-card"><span className="platform-eyebrow">Checking reset link</span><h1>Preparing your reset.</h1><p>We are validating your secure Firebase link.</p></section>;
  if (!code) return <section className="auth-card auth-small-card"><span className="platform-eyebrow">Reset link unavailable</span><h1>We could not verify this link.</h1>{error ? <p className="form-error" role="alert">{error}</p> : null}<Link className="platform-button platform-button-secondary" href="/forgot-password">Request a new link <span aria-hidden="true">↗</span></Link></section>;

  return <section className="auth-card auth-small-card"><div className="auth-card-heading"><span className="platform-eyebrow">Choose a new one</span><h1>Reset your password.</h1><p>Set a new password for <strong>{email}</strong>.</p></div><form className="auth-form" onSubmit={submit} noValidate><label className="platform-field-label" htmlFor="reset-password">New password<input id="reset-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" /></label><label className="platform-field-label" htmlFor="reset-confirm">Confirm password<input id="reset-confirm" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" /></label>{error ? <p className="form-error" role="alert">{error}</p> : null}<button className="platform-button platform-button-primary auth-submit" type="submit" disabled={submitting}>{submitting ? "Updating password…" : "Update password"} <span aria-hidden="true">↗</span></button></form></section>;
}
