"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/src/context/AuthContext";
import DemoNotifications from "@/src/components/common/DemoNotifications";

const travellerLinks = [
  { href: "/dashboard", label: "Overview", icon: "⌂" },
  { href: "/dashboard/bookings", label: "My bookings", icon: "▣" },
  { href: "/dashboard/stays", label: "Hotel stays", icon: "⌂" },
  { href: "/dashboard/requests", label: "Guide requests", icon: "⚑" },
  { href: "/dashboard/wishlist", label: "Wishlist", icon: "♡" },
  { href: "/dashboard/reviews", label: "My reviews", icon: "★" },
  { href: "/dashboard/profile", label: "Profile", icon: "◉" },
  { href: "/dashboard/settings", label: "Settings", icon: "⚙" },
];

const guideLinks = [
  { href: "/guide-dashboard", label: "Overview", icon: "⌂" },
  { href: "/guide-dashboard/experiences", label: "My experiences", icon: "✦" },
  { href: "/guide-dashboard/bookings", label: "Bookings", icon: "▣" },
  { href: "/guide-dashboard/requests", label: "Traveller requests", icon: "⚑" },
  { href: "/guide-dashboard/availability", label: "Availability", icon: "◷" },
  { href: "/guide-dashboard/reviews", label: "Reviews", icon: "★" },
  { href: "/guide-dashboard/profile", label: "Profile", icon: "◉" },
  { href: "/guide-dashboard/settings", label: "Settings", icon: "⚙" },
];

const pendingGuideLinks = [
  { href: "/guide-dashboard", label: "Overview", icon: "⌂" },
  { href: "/guide-dashboard/profile", label: "Profile", icon: "◉" },
  { href: "/guide-dashboard/settings", label: "Settings", icon: "⚙" },
];

const hotelOwnerLinks = [
  { href: "/hotel-dashboard", label: "Overview", icon: "⌂" },
  { href: "/hotel-dashboard/properties", label: "My properties", icon: "✦" },
  { href: "/hotel-dashboard/bookings", label: "Reservations", icon: "▣" },
  { href: "/hotel-dashboard/profile", label: "Profile", icon: "◉" },
  { href: "/hotel-dashboard/settings", label: "Settings", icon: "⚙" },
];

export default function DashboardFrame({
  role,
  title,
  eyebrow,
  children,
}: {
  role: "traveller" | "guide" | "owner";
  title: string;
  eyebrow: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { session, loading, error } = useAuth();

  const isApprovedGuide = session?.user.role === "guide";
  const isPendingGuide = session?.user.guideStatus === "pending";
  const isRejectedGuide = session?.user.guideStatus === "rejected";
  const hasGuideAccess = isApprovedGuide || isPendingGuide || isRejectedGuide;

  const isOwner = session?.user.role === "owner" || session?.user.role === "admin";

  let links = travellerLinks;
  if (role === "guide") {
    links = isApprovedGuide ? guideLinks : pendingGuideLinks;
  } else if (role === "owner") {
    links = hotelOwnerLinks;
  }

  if (loading) {
    return (
      <main className="platform-container dashboard-access">
        <span className="platform-eyebrow">A private corner of Ghoomo</span>
        <h1>Loading your dashboard.</h1>
        <p>We are verifying your account.</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="platform-container dashboard-access">
        <span className="platform-eyebrow">Authentication unavailable</span>
        <h1>We could not verify your account.</h1>
        <p>{error}</p>
        <Link className="platform-button platform-button-primary" href="/login">
          Return to sign in <span aria-hidden="true">↗</span>
        </Link>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="platform-container dashboard-access">
        <span className="platform-eyebrow">A private corner of Ghoomo</span>
        <h1>Sign in to see your dashboard.</h1>
        <p>Your dashboard is protected by your Firebase account and backend profile.</p>
        <Link className="platform-button platform-button-primary" href="/login">
          Open sign in <span aria-hidden="true">↗</span>
        </Link>
      </main>
    );
  }

  // Guide role access guard
  if (role === "guide" && !hasGuideAccess) {
    return (
      <main className="platform-container dashboard-access">
        <span className="platform-eyebrow">Different route, same account</span>
        <h1>This is a guide dashboard.</h1>
        <p>
          Your current account is registered as a {session.user.role}. If you wish to guide with us, submit a guide application.
        </p>
        <div style={{ display: "flex", gap: "12px", marginTop: "16px" }}>
          <Link className="platform-button platform-button-primary" href="/become-a-guide">
            Become a guide <span aria-hidden="true">↗</span>
          </Link>
          <Link className="platform-button platform-button-secondary" href="/dashboard">
            Go to traveller dashboard <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </main>
    );
  }

  // Prevent pending guides from accessing privileged guide routes directly
  const isPrivilegedGuidePath =
    pathname === "/guide-dashboard/experiences" ||
    pathname === "/guide-dashboard/bookings" ||
    pathname === "/guide-dashboard/availability" ||
    pathname === "/guide-dashboard/reviews";

  if (role === "guide" && isPrivilegedGuidePath && !isApprovedGuide) {
    return (
      <main className="platform-container dashboard-access">
        <span className="platform-eyebrow">Approval Required</span>
        <h1>Guide Functionality Locked</h1>
        <p>
          Managing experiences, bookings, availability, and reviews requires administrator approval of your guide application.
        </p>
        <Link className="platform-button platform-button-primary" href="/guide-dashboard">
          Back to guide overview <span aria-hidden="true">↗</span>
        </Link>
      </main>
    );
  }

  // Owner role access guard
  if (role === "owner" && !isOwner) {
    return (
      <main className="platform-container dashboard-access">
        <span className="platform-eyebrow">Partner Onboarding</span>
        <h1>Hotel Partner Dashboard</h1>
        <p>
          Your current account is registered as a {session.user.role}. To list your property and manage bookings, submit your hotel details.
        </p>
        <div style={{ display: "flex", gap: "12px", marginTop: "16px" }}>
          <Link className="platform-button platform-button-primary" href="/list-your-hotel">
            List your hotel <span aria-hidden="true">↗</span>
          </Link>
          <Link className="platform-button platform-button-secondary" href="/dashboard">
            Go to traveller dashboard <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </main>
    );
  }

  const roleLabel =
    role === "owner"
      ? session.user.role === "admin"
        ? "Platform Admin (Owner View)"
        : "Property Owner"
      : role === "guide"
        ? isApprovedGuide
          ? "Local guide"
          : isPendingGuide
            ? "Guide Applicant (Pending)"
            : "Guide Applicant"
        : "Traveller";

  return (
    <main className="platform-container dashboard-page">
      <div className="dashboard-heading">
        <div>
          <span className="platform-eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>Authenticated workspace · Firebase and backend permissions protect this account.</p>
        </div>
        <div className="dashboard-heading-actions">
          <DemoNotifications />
          <div className="dashboard-avatar" aria-hidden="true">
            {session.user.name.charAt(0)}
          </div>
        </div>
      </div>
      <div className="dashboard-layout">
        <aside className="dashboard-sidebar">
          <div className="dashboard-user">
            <div className="dashboard-user-avatar">{session.user.name.charAt(0)}</div>
            <div>
              <strong>{session.user.name}</strong>
              <span>{roleLabel}</span>
            </div>
          </div>
          <nav aria-label={`${role} dashboard navigation`}>
            {links.map((link) => (
              <Link
                className={pathname === link.href ? "dashboard-link-active" : ""}
                href={link.href}
                key={link.href}
              >
                <span aria-hidden="true">{link.icon}</span>
                {link.label}
              </Link>
            ))}
          </nav>
          {role === "owner" ? (
            <div className="dashboard-demo-note">
              <span aria-hidden="true">✓</span>
              <p>
                Live Property Owner Space
                <br />
                <small>Backed by MongoDB &amp; Firebase.</small>
              </p>
            </div>
          ) : role === "guide" ? (
            <div className="dashboard-demo-note">
              <span aria-hidden="true">✓</span>
              <p>
                {isApprovedGuide ? "Live Guide Space" : "Pending Application"}
                <br />
                <small>{isApprovedGuide ? "Backed by MongoDB & Firebase." : "Awaiting admin verification."}</small>
              </p>
            </div>
          ) : (
            <div className="dashboard-demo-note">
              <span aria-hidden="true">◌</span>
              <p>
                Live Traveller Space
                <br />
                <small>Backed by MongoDB &amp; Firebase.</small>
              </p>
            </div>
          )}
        </aside>
        <section className="dashboard-content">{children}</section>
      </div>
    </main>
  );
}
