import Link from "next/link";
import PlatformHeader from "@/src/components/layout/PlatformHeader";

interface PlatformShellProps {
  children: React.ReactNode;
  eyebrow?: string;
  title?: string;
  description?: string;
}

export default function PlatformShell({
  children,
  eyebrow,
  title,
  description,
}: PlatformShellProps) {
  return (
    <div className="platform-app">
      <PlatformHeader />
      {title ? (
        <section className="platform-page-intro">
          <div className="platform-container platform-page-intro-inner">
            <div>
              {eyebrow ? <span className="platform-eyebrow">{eyebrow}</span> : null}
              <h1>{title}</h1>
              {description ? <p>{description}</p> : null}
            </div>
            <div className="platform-page-intro-aside" aria-hidden="true">
              <span>GH</span>
              <span>01</span>
            </div>
          </div>
        </section>
      ) : null}
      {children}
      <footer className="platform-footer">
        <div className="platform-container platform-footer-inner">
          <div>
            <Link className="platform-footer-brand" href="/">
              Ghoomo<span>.</span>
            </Link>
            <p>Travel deeper. Belong for a while.</p>
          </div>
          <div className="platform-footer-links">
            <Link href="/explore">Destinations</Link>
            <Link href="/experiences">Experiences</Link>
            <Link href="/guides">Local guides</Link>
            <Link href="/become-a-guide">Become a guide</Link>
            <Link href="/">Ghoomo home</Link>
            <a href="mailto:hello@ghoomo.in">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
