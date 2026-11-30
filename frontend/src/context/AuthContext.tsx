"use client";

import { onAuthStateChanged } from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import { getFirebaseAuth, getFirebaseConfigError } from "@/src/services/firebase.client";
import {
  firebaseAuthService,
  getAuthErrorMessage,
  type AuthSession,
} from "@/src/services/firebase-auth.service";

interface AuthContextValue {
  session: AuthSession | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<AuthSession>;
  signInWithGoogle: (accountType?: "traveller" | "guide") => Promise<AuthSession>;
  register: (
    name: string,
    email: string,
    password: string,
    accountType?: "traveller" | "guide",
  ) => Promise<AuthSession>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const initialConfigError = getFirebaseConfigError();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(!initialConfigError);
  const [error, setError] = useState<string | null>(initialConfigError);

  useEffect(() => {
    const configError = getFirebaseConfigError();
    if (configError) return;

    let active = true;
    let unsubscribe: (() => void) | undefined;

    try {
      const auth = getFirebaseAuth();

      void firebaseAuthService
        .processGoogleRedirectResult()
        .then((redirectSession) => {
          if (!active || !redirectSession) return;
          setSession(redirectSession);
          setError(null);
          setLoading(false);
        })
        .catch((authError: unknown) => {
          if (!active) return;
          setError(getAuthErrorMessage(authError));
          setLoading(false);
        });

      unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (!active) return;
        if (!firebaseUser) {
          setSession(null);
          setLoading(false);
          return;
        }

        setLoading(true);
        void firebaseAuthService
          .restore(firebaseUser)
          .then((nextSession) => {
            if (!active) return;
            setSession(nextSession);
            setError(null);
          })
          .catch((authError: unknown) => {
            if (!active) return;
            setSession(null);
            setError(getAuthErrorMessage(authError));
          })
          .finally(() => {
            if (active) setLoading(false);
          });
      });
    } catch (authError: unknown) {
      queueMicrotask(() => {
        if (!active) return;
        setError(getAuthErrorMessage(authError));
        setLoading(false);
      });
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  async function signIn(email: string, password: string) {
    setError(null);
    try {
      const nextSession = await firebaseAuthService.signIn(email, password);
      setSession(nextSession);
      return nextSession;
    } catch (authError: unknown) {
      const message = getAuthErrorMessage(authError);
      setError(message);
      throw new Error(message);
    }
  }

  async function signInWithGoogle(accountType?: "traveller" | "guide") {
    setError(null);
    try {
      const nextSession = await firebaseAuthService.signInWithGoogle(accountType);
      setSession(nextSession);
      return nextSession;
    } catch (authError: unknown) {
      const message = getAuthErrorMessage(authError);
      setError(message);
      throw new Error(message);
    }
  }

  async function register(
    name: string,
    email: string,
    password: string,
    accountType: "traveller" | "guide" = "traveller",
  ) {
    setError(null);
    try {
      const nextSession = await firebaseAuthService.register(
        name,
        email,
        password,
        accountType,
      );
      setSession(nextSession);
      return nextSession;
    } catch (authError: unknown) {
      const message = getAuthErrorMessage(authError);
      setError(message);
      throw new Error(message);
    }
  }

  async function handleSignOut() {
    await firebaseAuthService.signOut();
    setSession(null);
    setError(null);
  }

  return (
    <AuthContext.Provider value={{ session, loading, error, signIn, signInWithGoogle, register, signOut: handleSignOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
