import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import AdminPropertiesView from "@/src/features/admin/AdminPropertiesView";

export const metadata: Metadata = {
  title: "Hotel & Property Review | Admin | Ghoomo",
  description: "Review and evaluate pending hotel and property listings.",
};

export default function AdminPropertiesPage() {
  return (
    <PlatformShell>
      <AdminPropertiesView />
    </PlatformShell>
  );
}

