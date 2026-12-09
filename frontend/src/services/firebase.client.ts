import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, type Auth, type User } from "firebase/auth";

const requiredEnvVars = [
  { key: "apiKey", name: "NEXT_PUBLIC_FIREBASE_API_KEY", value: process.env.NEXT_PUBLIC_FIREBASE_API_KEY },
  { key: "authDomain", name: "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", value: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN },
  { key: "projectId", name: "NEXT_PUBLIC_FIREBASE_PROJECT_ID", value: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID },
  { key: "appId", name: "NEXT_PUBLIC_FIREBASE_APP_ID", value: process.env.NEXT_PUBLIC_FIREBASE_APP_ID },
] as const;

export function getFirebaseConfigError(): string | null {
  const missing = requiredEnvVars.filter((v) => !v.value || v.value.trim() === "");
  return missing.length > 0
    ? `Firebase client configuration is missing environment variables: ${missing.map((v) => v.name).join(", ")}. Please define them in frontend/.env.local and restart the Next.js development server.`
    : null;
}

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let cachedAuth: Auth | null = null;

export function getFirebaseAuth(): Auth {
  const configError = getFirebaseConfigError();
  if (configError) throw new Error(configError);

  if (cachedAuth) return cachedAuth;

  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  cachedAuth = getAuth(app);
  return cachedAuth;
}

export async function getCurrentIdToken(): Promise<string | null> {
  try {
    const auth = getFirebaseAuth();
    let user: User | null = auth.currentUser;
    if (user) {
      return await user.getIdToken();
    }
    // Wait for auth to finish restoring session on page refresh or direct navigation
    if (typeof auth.authStateReady === "function") {
      await auth.authStateReady();
    }
    user = (auth as { currentUser: User | null }).currentUser;
    return user ? await user.getIdToken() : null;
  } catch {
    return null;
  }
}
