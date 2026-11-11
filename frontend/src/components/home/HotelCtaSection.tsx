import Link from "next/link";

export default function HotelCtaSection() {
  return (
    <section className="hotel-cta section" id="list-hotel" aria-labelledby="hotel-cta-heading">
      <div className="hotel-cta-copy">
        <span className="eyebrow">HOSPITALITY MEETS DISCOVERY</span>
        <h2 id="hotel-cta-heading">
          Your property.
          <br />
          Someone&apos;s next favourite stay<span>.</span>
        </h2>
        <p>
          Welcome travellers to your corner of the world. List your hotel on Ghomoo and help people find a stay worth remembering.
        </p>
        <div className="hotel-cta-actions">
          <Link href="/list-your-hotel" className="primary-button">
            List your hotel <span>↗</span>
          </Link>
          <Link href="/hotel-dashboard" className="hotel-cta-secondary-link">
            Already hosting? Manage your property
          </Link>
        </div>
        <small>Owner applications and listings are subject to verified review.</small>
      </div>

      <div className="hotel-cta-image">
        <img
          src="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=85"
          alt="Boutique heritage hotel courtyard at sunset"
          loading="lazy"
        />
      </div>

      <style jsx>{`
        .hotel-cta {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 65px;
          align-items: center;
          padding-top: 10px;
          padding-bottom: 110px;
        }

        .hotel-cta-copy {
          max-width: 500px;
        }

        .hotel-cta h2 {
          margin-top: 18px;
          font-family: "Playfair Display", Georgia, serif;
          font-size: clamp(32px, 4vw, 48px);
          font-weight: 600;
          line-height: 1.16;
          letter-spacing: -2px;
          color: var(--forest, #173d32);
        }

        .hotel-cta h2 span {
          color: var(--orange, #e88a43);
        }

        .hotel-cta p {
          margin: 18px 0 28px;
          color: var(--muted, #666e60);
          font-size: 14px;
          line-height: 1.85;
        }

        .hotel-cta-actions {
          display: flex;
          align-items: center;
          gap: 20px;
          flex-wrap: wrap;
        }

        .hotel-cta-secondary-link {
          font-size: 13px;
          font-weight: 600;
          color: var(--forest, #173d32);
          text-decoration: underline;
          text-underline-offset: 4px;
          transition: color 180ms ease;
        }

        .hotel-cta-secondary-link:hover {
          color: var(--orange, #e88a43);
        }

        .hotel-cta-copy > small {
          display: block;
          margin-top: 15px;
          color: var(--muted, #888e83);
          font-size: 11px;
        }

        .hotel-cta-image {
          height: 450px;
          overflow: hidden;
          border-radius: 5px;
          background: #e5dfd3;
        }

        .hotel-cta-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          filter: saturate(0.85);
          transition: transform 600ms cubic-bezier(0.2, 0.65, 0.3, 1);
        }

        .hotel-cta:hover .hotel-cta-image img {
          transform: scale(1.04);
        }

        @media (max-width: 1024px) {
          .hotel-cta {
            gap: 35px;
          }
        }

        @media (max-width: 768px) {
          .hotel-cta {
            grid-template-columns: 1fr;
            gap: 28px;
            padding-bottom: 80px;
          }

          .hotel-cta-image {
            height: 280px;
            order: -1;
          }

          .hotel-cta-copy {
            max-width: none;
          }

          .hotel-cta h2 {
            font-size: clamp(30px, 7vw, 40px);
            letter-spacing: -1.5px;
          }

          .hotel-cta-actions {
            flex-direction: column;
            align-items: flex-start;
            gap: 14px;
          }
        }
      `}</style>
    </section>
  );
}

