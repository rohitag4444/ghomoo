import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import AuthCard from "@/src/features/auth/AuthCard";
export const metadata: Metadata = { title: "Sign in | Ghoomo" };
export default function LoginPage() { return <PlatformShell><main className="auth-page platform-container"><AuthCard mode="login" /></main></PlatformShell>; }
