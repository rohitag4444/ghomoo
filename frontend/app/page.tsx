"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/src/context/AuthContext";
import HotelCtaSection from "@/src/components/home/HotelCtaSection";

const destinations = [
  {
    name: "Jaipur",
    region: "Rajasthan",
    image:
      "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Varanasi",
    region: "Uttar Pradesh",
    image:
      "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Kerala",
    region: "God's Own Country",
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Rishikesh",
    region: "Uttarakhand",
    image:
      "https://images.unsplash.com/photo-1587922546307-776227941871?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Udaipur",
    region: "Rajasthan",
    image:
      "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Goa",
    region: "Beaches & Beyond",
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=700&q=85",
  },
];

const experiences = [
  {
    title: "Heritage Walking Tour",
    city: "Jaipur",
    duration: "3 hours",
    price: "₹1,200",
    rating: "4.8",
    image:
      "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=700&q=85",
    tag: "Culture",
  },
  {
    title: "Street Food Adventure",
    city: "Delhi",
    duration: "3 hours",
    price: "₹1,000",
    rating: "4.9",
    image:
      "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=700&q=85",
    tag: "Food",
  },
  {
    title: "Backwater Village Tour",
    city: "Alleppey",
    duration: "4 hours",
    price: "₹1,500",
    rating: "4.8",
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=700&q=85",
    tag: "Nature",
  },
  {
    title: "Spiritual Varanasi Walk",
    city: "Varanasi",
    duration: "3 hours",
    price: "₹1,200",
    rating: "4.9",
    image:
      "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=700&q=85",
    tag: "Spiritual",
  },
  {
    title: "Himalayan Trek Experience",
    city: "Manali",
    duration: "6 hours",
    price: "₹2,500",
    rating: "4.7",
    image:
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=700&q=85",
    tag: "Adventure",
  },
  {
    title: "Local Art & Handicrafts",
    city: "Udaipur",
    duration: "3 hours",
    price: "₹1,000",
    rating: "4.6",
    image:
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=700&q=85",
    tag: "Art",
  },
];

const guides = [
  {
    name: "Aarav",
    city: "Jaipur",
    specialty: "History",
    rating: "4.9",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80",
  },
  {
    name: "Meera",
    city: "Kerala",
    specialty: "Culture",
    rating: "4.8",
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80",
  },
  {
    name: "Rohan",
    city: "Rishikesh",
    specialty: "Adventure",
    rating: "4.7",
    image:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80",
  },
  {
    name: "Priya",
    city: "Varanasi",
    specialty: "Spiritual",
    rating: "4.9",
    image:
      "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=300&q=80",
  },
];

const steps = [
  {
    icon: "⌕",
    title: "Explore",
    description: "Find unique experiences in your favorite destinations.",
  },
  {
    icon: "♧",
    title: "Choose a Guide",
    description: "Meet local guides and see their expertise.",
  },
  {
    icon: "▦",
    title: "Request Booking",
    description: "Send a booking request and start your journey.",
  },
];

export default function Home() {
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const { session, loading, signOut } = useAuth();
  const dashboardHref =
    session?.user.role === "admin"
      ? "/admin/guide-applications"
      : session?.user.role === "guide"
        ? "/guide-dashboard"
        : "/dashboard";

  useEffect(() => {
    const hasSeenIntro = sessionStorage.getItem("ghoomo-intro-seen");

    if (hasSeenIntro) {
      queueMicrotask(() => setShowIntro(false));
      return;
    }

    const timer = window.setTimeout(() => {
      sessionStorage.setItem("ghoomo-intro-seen", "true");
      setShowIntro(false);
    }, 2600);

    return () => window.clearTimeout(timer);
  }, []);



function finishIntro() {
  sessionStorage.setItem("ghoomo-intro-seen", "true");
  setShowIntro(false);
}

  const filteredDestinations = destinations.filter((destination) =>
    `${destination.name} ${destination.region}`
      .toLowerCase()
      .includes(search.toLowerCase().trim()),
  );

  function scrollToExperiences() {
    document
      .getElementById("experiences")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <main>
      
      {showIntro && (
        <section
          className="intro-screen"
          aria-label="Ghoomo introduction"
        >
          <div className="intro-glow" />

          <div className="intro-content">
            <p className="intro-label">FIND YOUR OWN INDIA</p>

            <h1 className="intro-logo">
              Ghoomo<span>.</span>
            </h1>

            <p className="intro-tagline">
              Don&apos;t just visit. Belong for a while.
            </p>
          </div>

          <button
            className="intro-skip"
            type="button"
            onClick={finishIntro}
          >
            Skip intro ↗
          </button>
        </section>
      )}

      <section className="hero" id="home">
        <header className="navbar">
          <a href="#home" className="brand" aria-label="Ghoomo home">
            <span className="brand-mark">✦</span>
            Ghoomo<span className="brand-dot">.</span>
          </a>

          <button
            className="menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
          >
            {menuOpen ? "✕" : "☰"}
          </button>

          <nav className={`nav-links ${menuOpen ? "nav-open" : ""}`}>
            <a href="#destinations" onClick={() => setMenuOpen(false)}>
              Explore
            </a>
            <a href="#experiences" onClick={() => setMenuOpen(false)}>
              Experiences
            </a>
            <a href="#guides" onClick={() => setMenuOpen(false)}>
              Local Guides
            </a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>
              How it works
            </a>
            <div className="nav-mobile-actions">
              {session ? (
                <>
                  <Link href={dashboardHref} onClick={() => setMenuOpen(false)}>
                    {session.user.role === "admin" ? "Admin Review" : "Dashboard"}
                  </Link>
                  <button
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
                href="/become-a-guide"
                className="nav-signup"
                onClick={() => setMenuOpen(false)}
              >
                Become a Guide <span>↗</span>
              </Link>
            </div>
          </nav>

          <div className="nav-actions">
            {session ? (
              <>
                <Link href={dashboardHref} className="nav-signin">
                  {session.user.role === "admin" ? "Admin Review" : "Dashboard"}
                </Link>
                <button
                  type="button"
                  className="nav-signin nav-signin-btn"
                  onClick={() => void signOut()}
                >
                  Sign out
                </button>
              </>
            ) : !loading ? (
              <>
                <Link href="/login" className="nav-signin">
                  Sign in
                </Link>
                <Link href="/signup" className="nav-signin">
                  Sign up
                </Link>
              </>
            ) : null}
            <Link href="/become-a-guide" className="nav-signup">
              Become a Guide <span>↗</span>
            </Link>
          </div>
        </header>

        <div className="hero-content">
          <span className="eyebrow hero-eyebrow">
            LOCAL GUIDES. REAL EXPERIENCES.
          </span>
          <h1>
            Explore India
            <br />
            <span>Differently.</span>
          </h1>
          <p className="hero-description">
            Go beyond the usual. Discover hidden gems, local stories, and
            unforgettable experiences with people who call it home.
          </p>

          <form
            className="search-bar"
            onSubmit={(event) => {
              event.preventDefault();
              scrollToExperiences();
              document
                .getElementById("destination-search-results")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <span className="search-pin">⌖</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Where do you want to go?"
              aria-label="Search destinations"
            />
            <button type="submit" aria-label="Search destinations">
              <span>⌕</span>
            </button>
          </form>

          <div className="hero-trust">
            <div className="trust-avatars">
              <img src={guides[0].image} alt="" />
              <img src={guides[1].image} alt="" />
              <img src={guides[2].image} alt="" />
            </div>
            <p>
              <strong>Made for curious travellers</strong>
              <span>Find your own way to explore India.</span>
            </p>
          </div>
        </div>

        <div className="hero-destinations">
          {destinations.slice(0, 4).map((destination, index) => (
            <a
              className="hero-destination"
              href="#destinations"
              key={destination.name}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <img src={destination.image} alt={destination.name} />
              <span className="hero-card-shade" />
              <span className="hero-card-copy">
                <strong>{destination.name}</strong>
                <small>{destination.region}</small>
              </span>
              <span className="hero-card-arrow">↗</span>
            </a>
          ))}
        </div>

        <a className="scroll-cue" href="#destinations">
          <span>SCROLL TO EXPLORE</span>
          <span className="scroll-line" />
        </a>
      </section>

      <section className="section destinations-section" id="destinations">
        <div className="section-heading">
          <div>
            <span className="eyebrow">THE JOURNEY STARTS HERE</span>
            <h2>Places that stay with you<span>.</span></h2>
            <p className="section-description">
              From timeless cities to quiet escapes, find a place that speaks
              to you.
            </p>
          </div>
          <span className="section-count">01 / DESTINATIONS</span>
        </div>

        <div className="destination-grid" id="destination-search-results">
          {filteredDestinations.length > 0 ? (
            filteredDestinations.map((destination, index) => (
              <a
                href="#experiences"
                className={`destination-card destination-card-${index % 3}`}
                key={destination.name}
              >
                <div className="destination-image">
                  <img src={destination.image} alt={destination.name} />
                  <span className="destination-number">
                    0{index + 1}
                  </span>
                  <span className="destination-arrow">↗</span>
                </div>
                <div className="destination-meta">
                  <h3>{destination.name}</h3>
                  <p>{destination.region}</p>
                </div>
              </a>
            ))
          ) : (
            <p className="empty-search">
              No matching destination yet. Try Jaipur, Kerala, Goa or Varanasi.
            </p>
          )}
        </div>
      </section>

      <section className="section experiences-section" id="experiences">
        <div className="section-heading">
          <div>
            <span className="eyebrow">MORE THAN JUST SIGHTSEEING</span>
            <h2>Experience the real India<span>.</span></h2>
            <p className="section-description">
              Small moments, local secrets, and stories you won&apos;t find in
              a guidebook.
            </p>
          </div>
          <span className="section-count">02 / EXPERIENCES</span>
        </div>

        <div className="experience-grid">
          {experiences.map((experience, index) => (
            <article className="experience-card" key={experience.title}>
              <a href="#how-it-works" className="experience-image">
                <img src={experience.image} alt={experience.title} />
                <span className="experience-tag">{experience.tag}</span>
                <span className="experience-open">↗</span>
              </a>
              <div className="experience-body">
                <div className="experience-location">{experience.city}</div>
                <h3>{experience.title}</h3>
                <div className="experience-details">
                  <span>◷ {experience.duration}</span>
                  <span className="rating">★ {experience.rating}</span>
                </div>
                <div className="experience-bottom">
                  <strong>{experience.price}</strong>
                  <span className="per-person">/ person · sample price</span>
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="demo-note">
          Illustrative experiences and prices for the landing page demo.
        </p>
      </section>

      <section className="guide-section" id="guides">
        <div className="guide-intro">
          <span className="eyebrow">THE PEOPLE BEHIND THE PLACES</span>
          <h2>
            Know a place
            <br />
            like a local<span>.</span>
          </h2>
          <p>
            The best journeys aren&apos;t just about where you go. They&apos;re
            about who you meet along the way.
          </p>
          <a className="text-link" href="#become-guide">
            Meet the local community <span>↗</span>
          </a>
        </div>

        <div className="guide-grid">
          {guides.map((guide, index) => (
            <article className="guide-card" key={guide.name}>
              <div className="guide-image">
                <img src={guide.image} alt={`Portrait of ${guide.name}`} />
                <span className="guide-index">0{index + 1}</span>
              </div>
              <h3>{guide.name}</h3>
              <p>
                {guide.city} <span>·</span> {guide.specialty}
              </p>
              <div className="guide-rating">★ {guide.rating}</div>
            </article>
          ))}
        </div>
      </section>

      <section className="how-section section" id="how-it-works">
        <div className="section-heading">
          <div>
            <span className="eyebrow">THOUGHTFULLY SIMPLE</span>
            <h2>Your next story, in three steps<span>.</span></h2>
          </div>
          <span className="section-count">03 / HOW IT WORKS</span>
        </div>

        <div className="steps-grid">
          {steps.map((step, index) => (
            <article className="step-card" key={step.title}>
              <span className="step-number">0{index + 1}</span>
              <span className="step-icon">{step.icon}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
              {index < steps.length - 1 && (
                <span className="step-connector">⟶</span>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="guide-cta section" id="become-guide">
        <div className="guide-cta-image">
          <img
            src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=85"
            alt="Friends sharing a travel experience"
          />
        </div>
        <div className="guide-cta-copy">
          <span className="eyebrow">YOUR CITY. YOUR STORIES.</span>
          <h2>
            Your home is
            <br />
            someone&apos;s next adventure<span>.</span>
          </h2>
          <p>
            Know the hidden corners, the best food spots, or the stories behind
            your city? Share what makes your place special.
          </p>
          <a href="mailto:hello@ghoomo.in" className="primary-button">
            Become a local guide <span>↗</span>
          </a>
          <small>Guide applications are subject to review.</small>
        </div>
      </section>

      <HotelCtaSection />

      <section className="closing-section">
        <span className="eyebrow">NOT JUST ANOTHER TRIP</span>
        <h2>
          Don&apos;t just visit.
          <br />
          <span>Belong for a while.</span>
        </h2>
        <a href="#destinations" className="closing-link">
          Find your experience <span>↗</span>
        </a>
      </section>

      <footer className="footer">
        <div className="footer-main">
          <div className="footer-brand">
            <a href="#home" className="brand">
              <span className="brand-mark">✦</span>
              Ghoomo<span className="brand-dot">.</span>
            </a>
            <p>Local guides. Real experiences.</p>
            <p>A different way to explore India.</p>
          </div>

          <div className="footer-column">
            <h4>Explore</h4>
            <a href="#destinations">Destinations</a>
            <a href="#experiences">Experiences</a>
            <a href="#guides">Local guides</a>
          </div>

          <div className="footer-column">
            <h4>Ghoomo</h4>
            <a href="#how-it-works">How it works</a>
            <a href="#become-guide">Become a guide</a>
            <a href="mailto:hello@ghoomo.in">Contact</a>
          </div>

          <div className="footer-column">
            <h4>Say hello</h4>
            <a href="mailto:hello@ghoomo.in">hello@ghoomo.in</a>
            <span>Made for curious travellers.</span>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Ghoomo. All rights reserved.</span>
          <a href="#home">Back to top ↑</a>
        </div>
      </footer>
    </main>
  );
}