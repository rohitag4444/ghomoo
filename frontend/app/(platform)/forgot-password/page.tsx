import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import { ForgotPasswordForm } from "@/src/features/auth/PasswordRecoveryForm";
export const metadata: Metadata = { title: "Forgot password | Ghoomo" };
export default function ForgotPasswordPage() { return <PlatformShell><main className="auth-page platform-container"><ForgotPasswordForm /></main></PlatformShell>; }
