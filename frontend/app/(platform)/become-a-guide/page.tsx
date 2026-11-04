import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import BecomeGuideForm from "@/src/features/guides/BecomeGuideForm";

export const metadata: Metadata = {
  title: "Become a guide | Ghoomo",
  description: "Share your city and the stories that make it yours.",
};

export default function BecomeAGuidePage() {
  return (
    <PlatformShell
      eyebrow="Your city. Your stories."
      title="Make room for someone else to belong."
      description="Tell us about the place you know best. Share context, not just coordinates, and build experiences people remember."
    >
      <main className="platform-container become-guide-page">
        <div className="become-guide-aside">
          <span className="platform-eyebrow">A thoughtful start</span>
          <h2>Local knowledge is a kind of generosity.</h2>
          <p>
            Ghoomo is built around hosts who share context, not just
            coordinates. Tell us what you would like to open up for a
            traveller.
          </p>
          <div className="become-guide-steps">
            <div>
              <span>01</span>
              <strong>Tell us your story</strong>
            </div>
            <div>
              <span>02</span>
              <strong>Our team reviews the application</strong>
            </div>
            <div>
              <span>03</span>
              <strong>Build experiences people remember</strong>
            </div>
          </div>
        </div>
        <BecomeGuideForm />
      </main>
    </PlatformShell>
  );
}
