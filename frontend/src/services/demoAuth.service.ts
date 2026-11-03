import { DEMO_STORAGE_KEYS, readDemoStorage, writeDemoStorage, removeDemoStorage } from "@/src/services/demoStorage.service";
import type { DemoSession, User } from "@/src/types/models";

const defaultTraveller: User = {
  id: "demo-traveller",
  name: "Ananya Sharma",
  email: "ananya@example.com",
  role: "traveller",
  profilePhotoUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=85",
};

let cachedSession: DemoSession | null = null;
let sessionInitialized = false;

function getStoredSession() {
  if (typeof window === "undefined") return null;
  if (!sessionInitialized) {
    cachedSession = readDemoStorage<DemoSession | null>(DEMO_STORAGE_KEYS.session, null);
    sessionInitialized = true;
  }
  return cachedSession;
}

export const demoAuthService = {
  getSession() {
    return getStoredSession();
  },

  signIn(email: string, role: "traveller" | "guide") {
    const user: User = {
      ...(role === "traveller"
        ? defaultTraveller
        : {
            id: "demo-guide",
            name: "Aarav Mehta",
            email: email || "guide@example.com",
            role: "guide" as const,
            profilePhotoUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=85",
          }),
      email: email || (role === "traveller" ? defaultTraveller.email : "guide@example.com"),
    };
    const session: DemoSession = { user, mode: "demo", signedInAt: new Date().toISOString() };
    cachedSession = session;
    sessionInitialized = true;
    writeDemoStorage(DEMO_STORAGE_KEYS.session, session);
    return session;
  },

  register(name: string, email: string, role: "traveller" | "guide") {
    const session = demoAuthService.signIn(email, role);
    const updated = { ...session, user: { ...session.user, name } };
    cachedSession = updated;
    writeDemoStorage(DEMO_STORAGE_KEYS.session, updated);
    return updated;
  },

  signOut() {
    cachedSession = null;
    sessionInitialized = true;
    removeDemoStorage(DEMO_STORAGE_KEYS.session);
  },
};

export { defaultTraveller };
