import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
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

async function ensureUserProfile(
  firebaseUser: FirebaseUser,
  preferredName?: string,
  accountType?: "traveller" | "guide",
): Promise<User> {
  const token = await firebaseUser.getIdToken();

  try {
    return await getProfile(firebaseUser, token);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 404) throw error;
  }

  const nameCandidate = preferredName?.trim() || firebaseUser.displayName?.trim();
  const validName = nameCandidate && nameCandidate.length >= 2 ? nameCandidate : "Traveller";

  try {
    const response = await apiFetch<ApiEnvelope<BackendUser>>("/users/me", {
      method: "POST",
      body: JSON.stringify({
        name: validName,
        profilePhotoUrl: firebaseUser.photoURL ?? "",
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
