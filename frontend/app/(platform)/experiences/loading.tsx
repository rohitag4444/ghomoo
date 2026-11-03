import PlatformShell from "@/src/components/layout/PlatformShell";

export default function ExperiencesLoading() {
  return <PlatformShell eyebrow="More than sightseeing" title="Find the feeling of a place." description="Loading local ways to travel."><section className="platform-container platform-loading-grid" aria-label="Loading experiences">{Array.from({ length: 6 }).map((_, index) => <div className="platform-skeleton-card" key={index}><div className="platform-skeleton platform-skeleton-image" /><div className="platform-skeleton platform-skeleton-line platform-skeleton-line-wide" /><div className="platform-skeleton platform-skeleton-line" /></div>)}</section></PlatformShell>;
}
