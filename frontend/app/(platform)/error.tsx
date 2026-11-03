"use client";

import PlatformShell from "@/src/components/layout/PlatformShell";
import ErrorState from "@/src/components/common/ErrorState";

export default function PlatformError({ reset }: { reset: () => void }) {
  return (
    <PlatformShell>
      <main className="platform-container platform-error-page">
        <ErrorState onRetry={reset} />
      </main>
    </PlatformShell>
  );
}
