import Link from "next/link";
import PlatformShell from "@/src/components/layout/PlatformShell";

export default function PlatformNotFound() {
  return (
    <PlatformShell>
      <main className="platform-container platform-not-found">
        <span className="platform-eyebrow">A quiet corner of the map</span>
        <h1>We couldn&apos;t find that place.</h1>
        <p>The destination may have moved, or the link may be from an earlier route.</p>
        <Link className="platform-button platform-button-primary" href="/explore">
          Return to explore <span aria-hidden="true">↗</span>
        </Link>
      </main>
    </PlatformShell>
  );
}
