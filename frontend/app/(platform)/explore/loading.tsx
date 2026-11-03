import PlatformShell from "@/src/components/layout/PlatformShell";

export default function ExploreLoading() {
  return (
    <PlatformShell
      eyebrow="The journey starts here"
      title="Find a place that feels like yours."
      description="Loading the next good place to begin."
    >
      <section className="platform-container platform-loading-grid" aria-label="Loading destinations">
        {Array.from({ length: 6 }).map((_, index) => (
          <div className="platform-skeleton-card" key={index}>
            <div className="platform-skeleton platform-skeleton-image" />
            <div className="platform-skeleton platform-skeleton-line platform-skeleton-line-wide" />
            <div className="platform-skeleton platform-skeleton-line" />
          </div>
        ))}
      </section>
    </PlatformShell>
  );
}
