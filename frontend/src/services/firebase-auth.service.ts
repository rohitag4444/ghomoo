import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  verifyPasswordResetCode,
  type User as FirebaseUser,
} from "firebase/auth";
import { ApiError, apiFetch, type ApiEnvelope } from "@/src/services/api/client";
import { getFirebaseAuth } from "@/src/services/firebase.client";
import type { User } from "@/src/types/models";

interface BackendUser {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role: User["role"] | "owner";
  profilePhotoUrl?: string;
  guideStatus?: "pending" | "approved" | "rejected" | null;
}

export interface AuthSession {
  user: User;
  firebaseUser: FirebaseUser;
}

function toAppUser(profile: BackendUser): User {
  const id = profile.id ?? profile._id;
  if (!id) throw new Error("The user profile returned by the API has no ID.");

  return {
    id,
    name: profile.name,
    email: profile.email,
    role: profile.role === "owner" ? "traveller" : profile.role,
    profilePhotoUrl: profile.profilePhotoUrl || undefined,
    guideStatus: profile.guideStatus || null,
  };
}

export function getAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : "";

  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "The email or password is incorrect.";
    case "auth/weak-password":
      return "Choose a stronger password.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";
    case "auth/network-request-failed":
      return "Unable to connect to Ghoomo server. Please check your network connection or verify the backend is running.";
    case "auth/expired-action-code":
    case "auth/invalid-action-code":
      return "This password reset link is invalid or has expired.";
    case "auth/popup-closed-by-user":
      return "Google sign-in was cancelled before completing.";
    case "auth/cancelled-popup-request":
      return "Another sign-in popup is already open. Please complete or close it and try again.";
    case "auth/popup-blocked":
      return "The sign-in popup was blocked by your browser. Please allow popups for this site and try again.";
    case "auth/account-exists-with-different-credential":
      return "An account already exists with this email using a different sign-in method. Please sign in with your email and password.";
    case "auth/operation-not-allowed":
      return "Google sign-in is not enabled in Firebase Authentication yet.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized for Google sign-in in Firebase Authentication.";
    default:
      if (
        error instanceof Error &&
        (error.message.includes("Failed to fetch") ||
          error.message.includes("Unable to connect to Ghoomo server") ||
          error.message.includes("ECONNREFUSED"))
      ) {
        return "Unable to connect to Ghoomo server. Please check your network connection or verify the backend is running.";
      }
      return error instanceof Error ? error.message : "Authentication failed.";
  }
}

async function getProfile(firebaseUser: FirebaseUser, token: string) {
  const response = await apiFetch<ApiEnvelope<BackendUser>>("/users/me", { token });
  if (!response.data) throw new Error("The API returned an empty user profile.");
  return toAppUser(response.data);
}

const inFlightProfileSync = new Map<string, Promise<User>>();
const GOOGLE_REDIRECT_ACCOUNT_TYPE_KEY = "ghoomo_google_redirect_account_type";
let cachedRedirectResultPromise: Promise<AuthSession | null> | null = null;

function savePendingRedirectAccountType(accountType?: "traveller" | "guide") {
  if (typeof window === "undefined") return;
  try {
    if (accountType) {
      window.sessionStorage.setItem(GOOGLE_REDIRECT_ACCOUNT_TYPE_KEY, accountType);
    } else {
      window.sessionStorage.removeItem(GOOGLE_REDIRECT_ACCOUNT_TYPE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function consumePendingRedirectAccountType(): "traveller" | "guide" | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const value = window.sessionStorage.getItem(GOOGLE_REDIRECT_ACCOUNT_TYPE_KEY);
    window.sessionStorage.removeItem(GOOGLE_REDIRECT_ACCOUNT_TYPE_KEY);
    return value === "guide" || value === "traveller" ? value : undefined;
  } catch {
    return undefined;
  }
}

function sanitizeName(preferredName?: string, displayName?: string | null): string {
  const candidate = (preferredName?.trim() || displayName?.trim() || "").slice(0, 100);
  return candidate.length >= 2 ? candidate : "Traveller";
}

function sanitizePhotoUrl(photoUrl?: string | null): string {
  const trimmed = photoUrl?.trim() ?? "";
  if (!trimmed || trimmed.length > 2048) return "";
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? trimmed : "";
  } catch {
    return "";
  }
}

async function syncUserProfile(
  firebaseUser: FirebaseUser,
  preferredName?: string,
  accountType?: "traveller" | "guide",
): Promise<User> {
  const token = await firebaseUser.getIdToken();

  try {
    const existing = await getProfile(firebaseUser, token);
    if (accountType === "guide" && existing.guideStatus === null && existing.role === "traveller") {
      const upgradeRes = await apiFetch<ApiEnvelope<BackendUser>>("/users/me", {
        method: "POST",
        body: JSON.stringify({ accountType: "guide" }),
        token,
      });
      if (upgradeRes.data) return toAppUser(upgradeRes.data);
    }
    return existing;
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 404) throw error;
  }

  const validName = sanitizeName(preferredName, firebaseUser.displayName);
  const validPhotoUrl = sanitizePhotoUrl(firebaseUser.photoURL);

  try {
    const response = await apiFetch<ApiEnvelope<BackendUser>>("/users/me", {
      method: "POST",
      body: JSON.stringify({
        name: validName,
        profilePhotoUrl: validPhotoUrl,
        accountType: accountType ?? "traveller",
      }),
      token,
    });

    if (!response.data) throw new Error("The API returned an empty user profile.");
    return toAppUser(response.data);
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      return getProfile(firebaseUser, token);
    }
    throw error;
  }
}

async function ensureUserProfile(
  firebaseUser: FirebaseUser,
  preferredName?: string,
  accountType?: "traveller" | "guide",
): Promise<User> {
  const existingInFlight = inFlightProfileSync.get(firebaseUser.uid);
  if (existingInFlight) {
    const user = await existingInFlight;
    if (accountType === "guide" && user.guideStatus === null && user.role === "traveller") {
      return syncUserProfile(firebaseUser, preferredName, accountType);
    }
    return user;
  }

  const syncPromise = syncUserProfile(firebaseUser, preferredName, accountType).finally(() => {
    inFlightProfileSync.delete(firebaseUser.uid);
  });
  inFlightProfileSync.set(firebaseUser.uid, syncPromise);
  return syncPromise;
}

async function createSession(
  firebaseUser: FirebaseUser,
  preferredName?: string,
  accountType?: "traveller" | "guide",
): Promise<AuthSession> {
  return { user: await ensureUserProfile(firebaseUser, preferredName, accountType), firebaseUser };
}

export const firebaseAuthService = {
  async register(
    name: string,
    email: string,
    password: string,
    accountType: "traveller" | "guide" = "traveller",
  ) {
    const trimmedName = name.trim();
    const credentials = await createUserWithEmailAndPassword(
      getFirebaseAuth(),
      email.trim(),
      password,
    );

    if (trimmedName) {
      try {
        await updateProfile(credentials.user, { displayName: trimmedName });
      } catch {
        // Non-blocking: session creation continues with trimmedName
      }
    }

    return createSession(credentials.user, trimmedName, accountType);
  },

  async signIn(email: string, password: string) {
    const credentials = await signInWithEmailAndPassword(
      getFirebaseAuth(),
      email.trim(),
      password,
    );
    return createSession(credentials.user);
  },

  async signInWithGoogle(accountType?: "traveller" | "guide") {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const credentials = await signInWithPopup(getFirebaseAuth(), provider);
      return createSession(credentials.user, undefined, accountType);
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String(error.code)
          : "";
      if (code === "auth/popup-blocked") {
        savePendingRedirectAccountType(accountType);
        await signInWithRedirect(getFirebaseAuth(), provider);
        return new Promise<AuthSession>(() => {
          // Page is redirecting to Firebase OAuth handler
        });
      }
      throw error;
    }
  },

  processGoogleRedirectResult(): Promise<AuthSession | null> {
    if (cachedRedirectResultPromise) {
      return cachedRedirectResultPromise;
    }

    cachedRedirectResultPromise = (async () => {
      const result = await getRedirectResult(getFirebaseAuth());
      const accountType = consumePendingRedirectAccountType();
      if (!result?.user) {
        return null;
      }
      return createSession(result.user, undefined, accountType);
    })();

    return cachedRedirectResultPromise;
  },

  restore(firebaseUser: FirebaseUser) {
    return createSession(firebaseUser);
  },

  signOut() {
    return signOut(getFirebaseAuth());
  },

  sendPasswordReset(email: string) {
    const actionCodeSettings =
      typeof window === "undefined"
        ? undefined
        : {
            url: `${window.location.origin}/reset-password`,
            handleCodeInApp: true,
          };

    return sendPasswordResetEmail(getFirebaseAuth(), email.trim(), actionCodeSettings);
  },

  verifyPasswordResetCode(code: string) {
    return verifyPasswordResetCode(getFirebaseAuth(), code);
  },

  confirmPasswordReset(code: string, password: string) {
    return confirmPasswordReset(getFirebaseAuth(), code, password);
  },
};
