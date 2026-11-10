"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/src/context/AuthContext";

type AuthMode = "login" | "signup";
type AccountType = "traveller" | "guide";

export default function AuthCard({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const { session, loading: authLoading, signIn, register, error: authError } = useAuth();
  const [accountType, setAccountType] = useState<AccountType>("traveller");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const roleParam = params.get("role") || params.get("type");
      if (roleParam === "guide") {
        setTimeout(() => {
          setAccountType("guide");
        }, 0);
      }
    }
  }, []);

  useEffect(() => {
    if (!authLoading && session) {
      router.replace(
        session.user.role === "admin"
          ? "/admin/guide-applications"
          : session.user.role === "guide" ||
              session.user.guideStatus === "approved" ||
              session.user.guideStatus === "pending" ||
              session.user.guideStatus === "rejected"
            ? "/guide-dashboard"
            : "/dashboard",
      );
    }
  }, [session, authLoading, router]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (mode === "signup" && name.trim().length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const nextSession =
        mode === "login"
          ? await signIn(email.trim(), password)
          : await register(name.trim(), email.trim(), password, accountType);

      if (mode === "signup" && accountType === "guide") {
        router.push("/guide-dashboard");
      } else {
        router.push(
          nextSession.user.role === "admin"
            ? "/admin/guide-applications"
            : nextSession.user.role === "guide" ||
                nextSession.user.guideStatus === "approved" ||
                nextSession.user.guideStatus === "pending" ||
                nextSession.user.guideStatus === "rejected"
              ? "/guide-dashboard"
              : "/dashboard",
        );
      }
    } catch (authErr: unknown) {
      setError(authErr instanceof Error ? authErr.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  }

  const visibleError = error || authError;

  return (
    <section className="auth-card">
      <div className="auth-card-heading">
        <span className="platform-eyebrow">{mode === "login" ? "Welcome back" : "Find your way in"}</span>
        <h1>{mode === "login" ? "Sign in to Ghoomo." : "Create your Ghoomo account."}</h1>
        <p>{mode === "login" ? "Pick up where your next good story begins." : "Save places, meet local guides, and keep your travel ideas together."}</p>
      </div>
      <form className="auth-form" onSubmit={submit} noValidate>
        {mode === "signup" ? (
          <label className="platform-field-label" htmlFor="auth-name">
            Full name
            <input id="auth-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
          </label>
        ) : null}
        <label className="platform-field-label" htmlFor="auth-email">
          Email address
          <input id="auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
        </label>
        {mode === "signup" ? (
          <div className="auth-role-field">
            <span className="platform-field-label">Account type</span>
            <div className="auth-role-options">
              <label
                className={`auth-role-option ${accountType === "traveller" ? "auth-role-selected" : ""}`}
              >
                <input
                  type="radio"
                  name="auth-role"
                  value="traveller"
                  checked={accountType === "traveller"}
                  onChange={() => setAccountType("traveller")}
                />
                <span>Traveller</span>
              </label>
              <label
                className={`auth-role-option ${accountType === "guide" ? "auth-role-selected" : ""}`}
              >
                <input
                  type="radio"
                  name="auth-role"
                  value="guide"
                  checked={accountType === "guide"}
                  onChange={() => setAccountType("guide")}
                />
                <span>Guide</span>
              </label>
            </div>
            {accountType === "guide" ? (
              <small>Your account will be upgraded to Guide after your application is reviewed and approved.</small>
            ) : null}
          </div>
        ) : null}
        <label className="platform-field-label" htmlFor="auth-password">
          Password
          <div className="password-input-wrap">
            <input id="auth-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} />
            <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button>
          </div>
        </label>
        {mode === "signup" ? (
          <label className="platform-field-label" htmlFor="auth-confirm-password">
            Confirm password
            <div className="password-input-wrap">
              <input id="auth-confirm-password" type={showConfirm ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" />
              <button type="button" onClick={() => setShowConfirm((value) => !value)} aria-label={showConfirm ? "Hide password" : "Show password"}>{showConfirm ? "Hide" : "Show"}</button>
            </div>
          </label>
        ) : null}
        {visibleError ? <p className="form-error" role="alert">{visibleError}</p> : null}
        <button className="platform-button platform-button-primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? (mode === "login" ? "Signing in…" : "Creating account…") : mode === "login" ? "Sign in" : "Create account"}
          <span aria-hidden="true">↗</span>
        </button>
      </form>
      <div className="auth-card-links">
        {mode === "login" ? <><Link href="/forgot-password">Forgot password?</Link><p>New to Ghoomo? <Link href="/signup">Create an account</Link></p></> : <p>Already have an account? <Link href="/login">Sign in</Link></p>}
      </div>
    </section>
  );
}
