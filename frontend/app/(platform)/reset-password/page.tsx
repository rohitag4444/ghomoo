import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import { ResetPasswordForm } from "@/src/features/auth/PasswordRecoveryForm";
export const metadata: Metadata = { title: "Reset password | Ghoomo" };
export default function ResetPasswordPage() { return <PlatformShell><main className="auth-page platform-container"><ResetPasswordForm /></main></PlatformShell>; }
