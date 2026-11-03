"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDemoAuth } from "@/src/context/DemoAuthContext";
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
  const { session } = useDemoAuth();
  const links = role === "guide" ? guideLinks : travellerLinks;
  const expectedRole = role;

  if (!session) return <main className="platform-container dashboard-access"><span className="platform-eyebrow">A private corner of Ghoomo</span><h1>Sign in to see your dashboard.</h1><p>Your dashboard is protected in the frontend demo. Real route authorization will be enforced by the backend session.</p><Link className="platform-button platform-button-primary" href="/login">Open demo sign in <span aria-hidden="true">↗</span></Link></main>;
  if (session.user.role !== expectedRole) return <main className="platform-container dashboard-access"><span className="platform-eyebrow">Different route, same account</span><h1>This is a {expectedRole} dashboard.</h1><p>Your current demo session is signed in as a {session.user.role}. Switch roles by signing out and opening the demo sign-in screen again.</p><Link className="platform-button platform-button-secondary" href={session.user.role === "guide" ? "/guide-dashboard" : "/dashboard"}>Go to my dashboard <span aria-hidden="true">↗</span></Link></main>;

  return <main className="platform-container dashboard-page"><div className="dashboard-heading"><div><span className="platform-eyebrow">{eyebrow}</span><h1>{title}</h1><p>Demo workspace · backend session and permissions will replace this local state.</p></div><div className="dashboard-heading-actions"><DemoNotifications /><div className="dashboard-avatar" aria-hidden="true">{session.user.name.charAt(0)}</div></div></div><div className="dashboard-layout"><aside className="dashboard-sidebar"><div className="dashboard-user"><div className="dashboard-user-avatar">{session.user.name.charAt(0)}</div><div><strong>{session.user.name}</strong><span>{role === "guide" ? "Local guide" : "Traveller"}</span></div></div><nav aria-label={`${role} dashboard navigation`}>{links.map((link) => <Link className={pathname === link.href ? "dashboard-link-active" : ""} href={link.href} key={link.href}><span aria-hidden="true">{link.icon}</span>{link.label}</Link>)}</nav><div className="dashboard-demo-note"><span aria-hidden="true">◌</span><p>Demo mode<br /><small>No backend changes are being made.</small></p></div></aside><section className="dashboard-content">{children}</section></div></main>;
}
