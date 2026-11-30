import { getFirebaseAuth } from "@/src/services/firebase.client";
import {
  firebaseAuthService,
  type AuthSession,
} from "@/src/services/firebase-auth.service";

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role?: "traveller";
}

export interface LoginRequest {
  email: string;
  password: string;
  role?: "traveller";
}

export type { AuthSession };

export const authService = {
  register(payload: RegisterRequest) {
    return firebaseAuthService.register(payload.name, payload.email, payload.password);
  },

  login(payload: LoginRequest) {
    return firebaseAuthService.signIn(payload.email, payload.password);
  },

  loginWithGoogle(accountType?: "traveller" | "guide") {
    return firebaseAuthService.signInWithGoogle(accountType);
  },

  logout(_token?: string) {
    void _token;
    return firebaseAuthService.signOut();
  },

  currentUser(_token?: string): Promise<AuthSession> {
    void _token;
    const currentUser = getFirebaseAuth().currentUser;
    return currentUser
      ? firebaseAuthService.restore(currentUser)
      : Promise.reject(new Error("No Firebase user is signed in."));
  },
};
