import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import AdminGuideApplicationsView from "@/src/features/admin/AdminGuideApplicationsView";

export const metadata: Metadata = {
  title: "Guide Application Review | Admin | Ghoomo",
  description: "Review and evaluate pending guide partner applications.",
};

export default function AdminGuideApplicationsPage() {
  return (
    <PlatformShell>
      <AdminGuideApplicationsView />
    </PlatformShell>
  );
}

