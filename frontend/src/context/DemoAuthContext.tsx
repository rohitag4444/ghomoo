"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { demoAuthService } from "@/src/services/demoAuth.service";
import type { DemoSession } from "@/src/types/models";

interface DemoAuthContextValue {
  session: DemoSession | null;
  isDemoMode: true;
  signIn: (email: string, role: "traveller" | "guide") => DemoSession;
  register: (name: string, email: string, role: "traveller" | "guide") => DemoSession;
  signOut: () => void;
}

const DemoAuthContext = createContext<DemoAuthContextValue | null>(null);

function subscribe(callback: () => void) {
  window.addEventListener("ghoomo-demo-data-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("ghoomo-demo-data-change", callback);
    window.removeEventListener("storage", callback);
  };
}

export function DemoAuthProvider({ children }: { children: React.ReactNode }) {
  const session = useSyncExternalStore(
    subscribe,
    () => demoAuthService.getSession(),
    () => null,
  );

  return (
    <DemoAuthContext.Provider
      value={{
        session,
        isDemoMode: true,
        signIn: demoAuthService.signIn,
        register: demoAuthService.register,
        signOut: demoAuthService.signOut,
      }}
    >
      {children}
    </DemoAuthContext.Provider>
  );
}

export function useDemoAuth() {
  const context = useContext(DemoAuthContext);
  if (!context) throw new Error("useDemoAuth must be used inside DemoAuthProvider");
  return context;
}
