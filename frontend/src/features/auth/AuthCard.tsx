"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/src/context/AuthContext";

type AuthMode = "login" | "signup";
type AccountType = "traveller" | "guide";

function getPostAuthRoute(
  user: { role: string; guideStatus?: string | null },
  preferGuideDashboard = false,
): string {
  if (preferGuideDashboard) return "/guide-dashboard";
  if (user.role === "admin") return "/admin/guide-applications";
  if (
    user.role === "guide" ||
    user.guideStatus === "approved" ||
    user.guideStatus === "pending" ||
    user.guideStatus === "rejected"
  ) {
    return "/guide-dashboard";
  }
  return "/dashboard";
}

function GoogleLogo() {
  return (
    <svg
      className="auth-google-icon"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function AuthCard({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const {
    session,
    loading: authLoading,
    signIn,
    signInWithGoogle,
    register,
    error: authError,
  } = useAuth();
  const [accountType, setAccountType] = useState<AccountType>("traveller");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const isBusy = submitting || googleSubmitting;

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
      router.replace(getPostAuthRoute(session.user));
    }
  }, [session, authLoading, router]);

  async function handleGoogleSignIn() {
    if (isBusy) return;
    setError("");
    setGoogleSubmitting(true);
    try {
      const nextSession = await signInWithGoogle(
        mode === "signup" ? accountType : undefined,
      );
      router.push(
        getPostAuthRoute(
          nextSession.user,
          mode === "signup" && accountType === "guide",
        ),
      );
    } catch (authErr: unknown) {
      setError(
        authErr instanceof Error ? authErr.message : "Google authentication failed.",
      );
    } finally {
      setGoogleSubmitting(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy) return;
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

      router.push(
        getPostAuthRoute(
          nextSession.user,
          mode === "signup" && accountType === "guide",
        ),
      );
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
      <div className="auth-social-section">
        <button
          type="button"
          className="auth-google-btn"
          onClick={handleGoogleSignIn}
          disabled={isBusy}
          aria-busy={googleSubmitting}
        >
          <GoogleLogo />
          <span>
            {googleSubmitting
              ? "Connecting to Google…"
              : mode === "login"
                ? "Continue with Google"
                : "Sign up with Google"}
          </span>
        </button>
        <div className="auth-divider" role="separator" aria-label="or">
          <span>OR</span>
        </div>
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
        <button className="platform-button platform-button-primary auth-submit" type="submit" disabled={isBusy}>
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
