"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/src/context/AuthContext";

const navigation = [
  { href: "/explore", label: "Explore" },
  { href: "/experiences", label: "Experiences" },
  { href: "/hotels", label: "Hotels" },
  { href: "/guides", label: "Local guides" },
];

export default function PlatformHeader() {
  const pathname = usePathname();
  const isAuthPage =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password";
  const isRoleDashboardPage =
    pathname.startsWith("/guide-dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/hotel-dashboard");
  const hideSearchAndSaved = isAuthPage || isRoleDashboardPage;

  const [menuOpen, setMenuOpen] = useState(false);
  const { session, loading, signOut } = useAuth();
  const dashboardHref =
    session?.user.role === "admin"
      ? "/admin/guide-applications"
      : session?.user.role === "owner"
        ? "/hotel-dashboard"
        : session?.user.role === "guide"
          ? "/guide-dashboard"
          : "/dashboard";

  return (
    <header className="platform-header">
      <div className="platform-header-inner">
        <Link className="platform-brand" href="/" aria-label="Ghoomo home">
          <span className="platform-brand-mark">✦</span>
          <span>
            Ghoomo<span className="platform-brand-dot">.</span>
          </span>
        </Link>

        <button
          className="platform-menu-button"
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? "×" : "☰"}
        </button>

        <nav
          className={`platform-nav ${menuOpen ? "platform-nav-open" : ""}`}
          aria-label="Platform navigation"
        >
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
              {item.label}
            </Link>
          ))}
          {!hideSearchAndSaved ? (
            <>
              <Link href="/search" onClick={() => setMenuOpen(false)}>Search</Link>
              <Link href="/wishlist" onClick={() => setMenuOpen(false)}>Saved</Link>
            </>
          ) : null}
          {session ? (
            <>
              <Link href={dashboardHref} onClick={() => setMenuOpen(false)}>
                Dashboard
              </Link>
              <button
                className="platform-nav-signout"
                type="button"
                onClick={() => {
                  void signOut();
                  setMenuOpen(false);
                }}
              >
                Sign out
              </button>
            </>
          ) : !loading ? (
            <>
              <Link href="/login" onClick={() => setMenuOpen(false)}>
                Sign in
              </Link>
              <Link href="/signup" onClick={() => setMenuOpen(false)}>
                Sign up
              </Link>
            </>
          ) : null}
          <Link
            className="platform-header-cta"
            href="/become-a-guide"
            onClick={() => setMenuOpen(false)}
          >
            Become a guide <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
