"use client";

import Link from "next/link";
import PlatformShell from "@/src/components/layout/PlatformShell";
import { useAuth } from "@/src/context/AuthContext";
import HotelListingForm from "@/src/features/hotels/HotelListingForm";

export default function ListYourHotelPage() {
  const { session, loading } = useAuth();

  return (
    <PlatformShell>
      <main className="platform-container" style={{ paddingBottom: "80px" }}>
        {loading ? (
          <div className="dashboard-access">
            <span className="platform-eyebrow">Hospitality Meets Discovery</span>
            <h1>Loading onboarding portal…</h1>
            <p>Verifying authentication status.</p>
          </div>
        ) : !session ? (
          <div>
            <div className="dashboard-welcome" style={{ marginBottom: "40px" }}>
              <div>
                <span className="platform-eyebrow">HOSPITALITY MEETS DISCOVERY</span>
                <h2>Your property. Someone&apos;s next favourite stay.</h2>
                <p>
                  Welcome mindful travellers to your corner of the world. List your boutique hotel, heritage haveli, homestay, or guest house on Ghomoo.
                </p>
              </div>
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                <Link
                  href="/login?redirect=/list-your-hotel"
                  className="platform-button platform-button-primary"
                >
                  Sign in to list <span aria-hidden="true">↗</span>
                </Link>
                <Link
                  href="/signup?redirect=/list-your-hotel"
                  className="platform-button platform-button-secondary"
                >
                  Create owner account
                </Link>
              </div>
            </div>

            <div className="dashboard-two-column" style={{ marginBottom: "40px" }}>
              <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                  <div>
                    <span className="platform-eyebrow">Why Host on Ghomoo</span>
                    <h3>Thoughtful travel, direct connection</h3>
                  </div>
                </div>
                <div style={{ display: "grid", gap: "16px", marginTop: "12px" }}>
                  <div>
                    <strong style={{ color: "#173d32", display: "block" }}>Zero upfront listing fees</strong>
                    <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#666" }}>
                      List your properties for free. Only transparent marketplace terms apply.
                    </p>
                  </div>
                  <div>
                    <strong style={{ color: "#173d32", display: "block" }}>Cultural & heritage audience</strong>
                    <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#666" }}>
                      Connect with travellers looking for slow, meaningful stays and stories across India.
                    </p>
                  </div>
                  <div>
                    <strong style={{ color: "#173d32", display: "block" }}>Full inventory & price control</strong>
                    <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#666" }}>
                      You set your own nightly rates, guest limits, and check-in policies directly from your dashboard.
                    </p>
                  </div>
                </div>
              </section>

              <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                  <div>
                    <span className="platform-eyebrow">The Onboarding Journey</span>
                    <h3>How it works</h3>
                  </div>
                </div>
                <div style={{ display: "grid", gap: "16px", marginTop: "12px" }}>
                  <div style={{ display: "flex", gap: "14px" }}>
                    <span style={{ width: "28px", height: "28px", borderRadius: "50%", background: "#173d32", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "12px", flexShrink: 0 }}>
                      1
                    </span>
                    <div>
                      <strong style={{ display: "block" }}>Submit your details</strong>
                      <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#666" }}>
                        Provide your photos, address, nightly rate, and amenities in our multi-step form.
                      </p>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "14px" }}>
                    <span style={{ width: "28px", height: "28px", borderRadius: "50%", background: "#173d32", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "12px", flexShrink: 0 }}>
                      2
                    </span>
                    <div>
                      <strong style={{ display: "block" }}>Admin review & verification</strong>
                      <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#666" }}>
                        Our team verifies location and details to ensure safe, authentic stays for guests.
                      </p>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "14px" }}>
                    <span style={{ width: "28px", height: "28px", borderRadius: "50%", background: "#173d32", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "12px", flexShrink: 0 }}>
                      3
                    </span>
                    <div>
                      <strong style={{ display: "block" }}>Go live & welcome guests</strong>
                      <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#666" }}>
                        Manage reservations, confirm bookings, and track performance in your Hotel Dashboard.
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        ) : (
          <div>
            <div className="dashboard-subheading" style={{ marginBottom: "28px" }}>
              <div>
                <span className="platform-eyebrow">Property Onboarding</span>
                <h2>List your property on Ghomoo</h2>
                <p>Welcome travellers to your boutique stay, homestay, or hotel.</p>
              </div>
              <Link href="/hotel-dashboard" className="platform-button platform-button-secondary">
                View my properties <span aria-hidden="true">↗</span>
              </Link>
            </div>

            <HotelListingForm />
          </div>
        )}
      </main>
    </PlatformShell>
  );
}

