import PlatformShell from "@/src/components/layout/PlatformShell";

export default function DestinationLoading() {
  return (
    <PlatformShell>
      <main className="platform-container destination-detail-loading" aria-label="Loading destination">
        <div className="platform-skeleton platform-skeleton-breadcrumb" />
        <div className="platform-skeleton platform-skeleton-title" />
        <div className="destination-loading-layout">
          <div className="platform-skeleton platform-skeleton-detail-image" />
          <div className="platform-skeleton platform-skeleton-detail-copy" />
        </div>
      </main>
    </PlatformShell>
  );
}
