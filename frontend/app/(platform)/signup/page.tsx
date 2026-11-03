import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import AuthCard from "@/src/features/auth/AuthCard";
export const metadata: Metadata = { title: "Create an account | Ghoomo" };
export default function SignupPage() { return <PlatformShell><main className="auth-page platform-container"><AuthCard mode="signup" /></main></PlatformShell>; }
