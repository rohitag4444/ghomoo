import Image from "next/image";
import Link from "next/link";
import type { Experience } from "@/src/types/models";
import { mockDestinations } from "@/src/data/destinations";
import { getGuideById } from "@/src/data/guides";
import { getRelatedExperiences } from "@/src/data/experiences";
import { getReviewsForExperience } from "@/src/data/reviews";
import ExperienceCard from "@/src/components/cards/ExperienceCard";
import SaveExperienceButton from "@/src/components/common/SaveExperienceButton";
import StarRating from "@/src/components/common/StarRating";
import ExperienceGallery from "@/src/features/experiences/ExperienceGallery";
import { formatCategory, formatPrice } from "@/src/utils/format";

interface ExperienceDetailViewProps {
  experience: Experience;
}

export default function ExperienceDetailView({ experience }: ExperienceDetailViewProps) {
  const guide = getGuideById(experience.guideId);
  const destination = mockDestinations.find((item) => item.id === experience.destinationId);
  const reviews = getReviewsForExperience(experience.id);
  const related = getRelatedExperiences(experience);

  return (
    <main className="platform-container experience-detail">
      <nav className="platform-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/experiences">Experiences</Link><span aria-hidden="true">/</span><span aria-current="page">{experience.title}</span>
      </nav>

      <div className="experience-detail-heading">
        <div>
          <span className="platform-eyebrow">{formatCategory(experience.category)} · {experience.city}</span>
          <h1>{experience.title}</h1>
          <p>{experience.location} <span aria-hidden="true">·</span> {experience.durationLabel} <span aria-hidden="true">·</span> {formatCategory(experience.difficulty)} pace</p>
        </div>
        <div className="experience-detail-heading-actions"><StarRating rating={experience.rating} reviewCount={experience.reviewCount} /><SaveExperienceButton experienceId={experience.id} experienceName={experience.title} className="save-button-large" /></div>
      </div>

      <div className="experience-detail-hero">
        <ExperienceGallery title={experience.title} images={experience.gallery} />
        <aside className="experience-booking-card" aria-labelledby="experience-booking-heading">
          <span className="platform-eyebrow">Make a day of it</span>
          <h2 id="experience-booking-heading">A local way into {experience.city}.</h2>
          <p>{experience.shortDescription}</p>
          <div className="experience-price-block"><span>From</span><strong>{formatPrice(experience.price)}</strong><small>per person</small></div>
          <div className="experience-booking-facts"><div><span>Group size</span><strong>Up to {experience.maxGroupSize}</strong></div><div><span>Languages</span><strong>{experience.languages.join(" · ")}</strong></div><div><span>Next dates</span><strong>{experience.availableDates.length} dates available</strong></div></div>
          <Link href={`/booking/${experience.id}`} className="platform-button platform-button-primary">Book this experience <span aria-hidden="true">↗</span></Link>
          <p className="experience-demo-note">Demo booking only · no payment is collected.</p>
        </aside>
      </div>

      <div className="experience-detail-layout">
        <article className="experience-detail-main">
          <span className="platform-eyebrow">The feeling of the place</span>
          <h2>Come for the activity. Stay for the context.</h2>
          <p>{experience.description}</p>

          <section className="experience-detail-section" aria-labelledby="experience-highlights-heading"><div className="detail-section-heading"><div><span className="platform-eyebrow">Good to know</span><h3 id="experience-highlights-heading">Highlights</h3></div><span className="detail-section-index">01</span></div><ul className="experience-highlight-list">{experience.highlights.map((item) => <li key={item}><span aria-hidden="true">✦</span>{item}</li>)}</ul></section>

          <section className="experience-detail-section" aria-labelledby="experience-included-heading"><div className="detail-section-heading"><div><span className="platform-eyebrow">Set expectations</span><h3 id="experience-included-heading">What&apos;s included</h3></div><span className="detail-section-index">02</span></div><div className="included-grid"><div><h4>Included</h4><ul>{experience.included.map((item) => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}</ul></div><div><h4>Not included</h4><ul>{experience.excluded.map((item) => <li key={item}><span aria-hidden="true">×</span>{item}</li>)}</ul></div></div></section>

          <section className="experience-detail-section" aria-labelledby="experience-cancellation-heading"><div className="detail-section-heading"><div><span className="platform-eyebrow">Plans can change</span><h3 id="experience-cancellation-heading">Cancellation</h3></div><span className="detail-section-index">03</span></div><p className="experience-policy-copy">{experience.cancellationPolicy}</p></section>

          <section className="experience-detail-section" aria-labelledby="experience-reviews-heading"><div className="detail-section-heading"><div><span className="platform-eyebrow">From travellers</span><h3 id="experience-reviews-heading">Reviews</h3></div><StarRating rating={experience.rating} reviewCount={experience.reviewCount} /></div>{reviews.length ? <div className="experience-review-list">{reviews.map((review) => <article className="experience-review" key={review.id}><div className="experience-review-top"><strong>{review.authorName}</strong><span>{review.verifiedBooking ? "Verified demo booking" : "Traveller review"}</span><StarRating rating={review.rating} /></div>{review.title ? <h4>{review.title}</h4> : null}<p>{review.comment}</p><time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</time></article>)}</div> : <p className="experience-policy-copy">No reviews yet. Be the first traveller to share the feeling.</p>}<Link className="platform-text-button" href="/dashboard/reviews">See your review history <span aria-hidden="true">↗</span></Link></section>
        </article>

        <aside className="experience-detail-side-column">
          {guide ? <section className="experience-guide-panel" aria-labelledby="experience-guide-heading"><span className="platform-eyebrow">Your local connection</span><h2 id="experience-guide-heading">Meet your guide</h2><div className="experience-guide-card"><Image src={guide.image} alt={guide.name} width={72} height={72} /><div><h3>{guide.name}</h3><p>{guide.shortIntro}</p><StarRating rating={guide.rating} reviewCount={guide.reviewCount} /></div></div><div className="experience-guide-tags">{guide.languages.map((language) => <span key={language}>{language}</span>)}{guide.expertise.slice(0, 2).map((skill) => <span key={skill}>{skill}</span>)}</div><Link className="platform-text-button" href={`/guides/${guide.slug}`}>View guide profile <span aria-hidden="true">↗</span></Link></section> : null}
          {destination ? <section className="experience-destination-panel"><span className="platform-eyebrow">Keep exploring</span><h2>More from {destination.name}</h2><p>{destination.shortDescription}</p><Link className="platform-button platform-button-secondary" href={`/destinations/${destination.slug}`}>See destination <span aria-hidden="true">↗</span></Link></section> : null}
        </aside>
      </div>

      <section className="related-destinations" aria-labelledby="related-experiences-heading"><div className="related-destinations-heading"><div><span className="platform-eyebrow">One good idea leads to another</span><h2 id="related-experiences-heading">You may also like</h2></div><Link className="platform-text-button" href="/experiences">View all experiences <span aria-hidden="true">↗</span></Link></div><div className="experience-card-grid-platform related-experience-grid">{related.map((item) => <ExperienceCard key={item.id} experience={item} compact />)}</div></section>
    </main>
  );
}
