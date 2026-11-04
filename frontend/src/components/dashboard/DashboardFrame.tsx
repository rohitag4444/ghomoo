"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/src/context/AuthContext";
import DemoNotifications from "@/src/components/common/DemoNotifications";

const travellerLinks = [
  { href: "/dashboard", label: "Overview", icon: "⌂" },
  { href: "/dashboard/bookings", label: "My bookings", icon: "▣" },
  { href: "/dashboard/wishlist", label: "Wishlist", icon: "♡" },
  { href: "/dashboard/reviews", label: "My reviews", icon: "★" },
  { href: "/dashboard/profile", label: "Profile", icon: "◉" },
  { href: "/dashboard/settings", label: "Settings", icon: "⚙" },
];

const guideLinks = [
  { href: "/guide-dashboard", label: "Overview", icon: "⌂" },
  { href: "/guide-dashboard/experiences", label: "My experiences", icon: "✦" },
  { href: "/guide-dashboard/bookings", label: "Bookings", icon: "▣" },
  { href: "/guide-dashboard/availability", label: "Availability", icon: "◷" },
  { href: "/guide-dashboard/reviews", label: "Reviews", icon: "★" },
  { href: "/guide-dashboard/profile", label: "Profile", icon: "◉" },
  { href: "/guide-dashboard/settings", label: "Settings", icon: "⚙" },
];

export default function DashboardFrame({ role, title, eyebrow, children }: { role: "traveller" | "guide"; title: string; eyebrow: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const { session, loading, error } = useAuth();
  const links = role === "guide" ? guideLinks : travellerLinks;
  const expectedRole = role;

  if (loading) return <main className="platform-container dashboard-access"><span className="platform-eyebrow">A private corner of Ghoomo</span><h1>Loading your dashboard.</h1><p>We are verifying your account.</p></main>;
  if (error) return <main className="platform-container dashboard-access"><span className="platform-eyebrow">Authentication unavailable</span><h1>We could not verify your account.</h1><p>{error}</p><Link className="platform-button platform-button-primary" href="/login">Return to sign in <span aria-hidden="true">↗</span></Link></main>;
  if (!session) return <main className="platform-container dashboard-access"><span className="platform-eyebrow">A private corner of Ghoomo</span><h1>Sign in to see your dashboard.</h1><p>Your dashboard is protected by your Firebase account and backend profile.</p><Link className="platform-button platform-button-primary" href="/login">Open sign in <span aria-hidden="true">↗</span></Link></main>;
  if (session.user.role !== expectedRole) return <main className="platform-container dashboard-access"><span className="platform-eyebrow">Different route, same account</span><h1>This is a {expectedRole} dashboard.</h1><p>Your current account is signed in as a {session.user.role}. Open the dashboard assigned to your account.</p><Link className="platform-button platform-button-secondary" href={session.user.role === "guide" ? "/guide-dashboard" : "/dashboard"}>Go to my dashboard <span aria-hidden="true">↗</span></Link></main>;

  return <main className="platform-container dashboard-page"><div className="dashboard-heading"><div><span className="platform-eyebrow">{eyebrow}</span><h1>{title}</h1><p>Authenticated workspace · Firebase and backend permissions protect this account.</p></div><div className="dashboard-heading-actions"><DemoNotifications /><div className="dashboard-avatar" aria-hidden="true">{session.user.name.charAt(0)}</div></div></div><div className="dashboard-layout"><aside className="dashboard-sidebar"><div className="dashboard-user"><div className="dashboard-user-avatar">{session.user.name.charAt(0)}</div><div><strong>{session.user.name}</strong><span>{role === "guide" ? "Local guide" : "Traveller"}</span></div></div><nav aria-label={`${role} dashboard navigation`}>{links.map((link) => <Link className={pathname === link.href ? "dashboard-link-active" : ""} href={link.href} key={link.href}><span aria-hidden="true">{link.icon}</span>{link.label}</Link>)}</nav>{role === "guide" ? <div className="dashboard-demo-note"><span aria-hidden="true">✓</span><p>Live Guide Space<br /><small>Backed by MongoDB & Firebase.</small></p></div> : <div className="dashboard-demo-note"><span aria-hidden="true">◌</span><p>Demo content<br /><small>Account authentication is live.</small></p></div>}</aside><section className="dashboard-content">{children}</section></div></main>;
}
