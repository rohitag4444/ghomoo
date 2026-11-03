import Link from "next/link";
import Image from "next/image";
import DestinationCard from "@/src/components/cards/DestinationCard";
import SaveDestinationButton from "@/src/components/common/SaveDestinationButton";
import StarRating from "@/src/components/common/StarRating";
import DestinationGallery from "@/src/features/destinations/DestinationGallery";
import { getRelatedDestinations } from "@/src/data/destinations";
import type { Destination } from "@/src/types/models";
import { formatCategory, formatPrice } from "@/src/utils/format";

interface DestinationDetailViewProps {
  destination: Destination;
}

export default function DestinationDetailView({ destination }: DestinationDetailViewProps) {
  const relatedDestinations = getRelatedDestinations(destination);

  return (
    <>
      <main className="platform-container destination-detail">
        <nav className="platform-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/explore">Explore</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{destination.name}</span>
        </nav>

        <div className="destination-detail-heading">
          <div>
            <span className="platform-eyebrow">{formatCategory(destination.category)} · {destination.region}</span>
            <h1>{destination.name}</h1>
            <p className="destination-detail-location">{destination.city}, {destination.state}, {destination.country}</p>
          </div>
          <div className="destination-detail-heading-actions">
            <StarRating rating={destination.rating} reviewCount={destination.reviewCount} />
            <SaveDestinationButton destinationId={destination.id} destinationName={destination.name} className="save-button-large" />
          </div>
        </div>

        <div className="destination-detail-hero">
          <DestinationGallery name={destination.name} images={destination.gallery} />
          <aside className="destination-detail-aside">
            <span className="platform-eyebrow">Plan your stay</span>
            <h2>Make space for the unexpected.</h2>
            <p>{destination.shortDescription}</p>
            <div className="destination-detail-stat-list">
              <div><span>Good for</span><strong>{destination.estimatedVisitDuration}</strong></div>
              <div><span>Start from</span><strong>{formatPrice(destination.startingPrice)} <small>/ person</small></strong></div>
              <div><span>Travel styles</span><strong>{destination.travelTypes.slice(0, 2).map(formatCategory).join(" · ")}</strong></div>
            </div>
            <Link className="platform-button platform-button-primary" href="#experiences">
              See ways to experience it <span aria-hidden="true">↘</span>
            </Link>
            <p className="destination-detail-note">Demo discovery data · availability will connect to the booking service.</p>
          </aside>
        </div>

        <div className="destination-detail-content">
          <article className="destination-detail-main-copy">
            <span className="platform-eyebrow">A little context</span>
            <h2>Arrive curious. Leave with a story.</h2>
            <p>{destination.description}</p>

            <section className="destination-detail-section" aria-labelledby="best-time-heading">
              <div className="detail-section-heading">
                <div>
                  <span className="platform-eyebrow">Timing matters</span>
                  <h3 id="best-time-heading">Best time to visit</h3>
                </div>
                <span className="detail-section-index">01</span>
              </div>
              <div className="detail-chip-list">
                {destination.bestTimeToVisit.map((month) => <span key={month} className="detail-chip">{month}</span>)}
              </div>
            </section>

            <section className="destination-detail-section" aria-labelledby="nearby-heading">
              <div className="detail-section-heading">
                <div>
                  <span className="platform-eyebrow">Worth the detour</span>
                  <h3 id="nearby-heading">Nearby attractions</h3>
                </div>
                <span className="detail-section-index">02</span>
              </div>
              <div className="nearby-attraction-list">
                {destination.nearbyAttractions.map((attraction) => (
                  <div className="nearby-attraction" key={attraction.name}>
                    <div><h4>{attraction.name}</h4><span>{attraction.distance}</span></div>
                    <p>{attraction.description}</p>
                  </div>
                ))}
              </div>
            </section>
          </article>

          <aside className="destination-detail-side-column">
            <section className="destination-experiences-panel" id="experiences" aria-labelledby="available-experiences-heading">
              <span className="platform-eyebrow">Go beyond the postcard</span>
              <h2 id="available-experiences-heading">Available experiences</h2>
              <ul>
                {destination.availableExperiences.map((experience) => <li key={experience}><span aria-hidden="true">↗</span>{experience}</li>)}
              </ul>
              <Link className="platform-text-button" href="/explore">Keep exploring <span aria-hidden="true">↗</span></Link>
            </section>

            <section className="destination-guides-panel" aria-labelledby="local-guides-heading">
              <span className="platform-eyebrow">People behind the place</span>
              <h2 id="local-guides-heading">Local guides</h2>
              <div className="destination-guide-list">
                {destination.guides.map((guide) => (
                  <div className="destination-guide" key={guide.id}>
                    <Image src={guide.image} alt={guide.name} width={52} height={52} />
                    <div>
                      <h3>{guide.name}</h3>
                      <p>{guide.specialties.join(" · ")}</p>
                      <StarRating rating={guide.rating} reviewCount={guide.reviewCount} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="destination-detail-note">Guide profiles and booking availability will connect in the guides module.</p>
            </section>
          </aside>
        </div>

        <section className="related-destinations" aria-labelledby="related-destinations-heading">
          <div className="related-destinations-heading">
            <div>
              <span className="platform-eyebrow">Keep the map open</span>
              <h2 id="related-destinations-heading">You may also like</h2>
            </div>
            <Link className="platform-text-button" href="/explore">View all destinations <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="destination-card-grid related-destination-grid">
            {relatedDestinations.map((related) => <DestinationCard key={related.id} destination={related} compact />)}
          </div>
        </section>
      </main>
    </>
  );
}
