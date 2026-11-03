import Link from "next/link";
import Image from "next/image";
import type { Destination } from "@/src/types/models";
import { formatCategory, formatPrice } from "@/src/utils/format";
import StarRating from "@/src/components/common/StarRating";
import SaveDestinationButton from "@/src/components/common/SaveDestinationButton";

interface DestinationCardProps {
  destination: Destination;
  compact?: boolean;
}

export default function DestinationCard({
  destination,
  compact = false,
}: DestinationCardProps) {
  return (
    <article className={`destination-card-platform ${compact ? "destination-card-compact" : ""}`}>
      <div className="destination-card-image-wrap">
        <Link href={`/destinations/${destination.slug}`} className="destination-card-image-link" aria-label={`Explore ${destination.name}`}>
          <Image
            src={destination.image}
            alt={`${destination.name}, ${destination.state}`}
            fill
            sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 33vw"
          />
          <span className="destination-card-category">{formatCategory(destination.category)}</span>
        </Link>
        <SaveDestinationButton
          destinationId={destination.id}
          destinationName={destination.name}
        />
      </div>
      <Link href={`/destinations/${destination.slug}`} className="destination-card-body">
        <div className="destination-card-heading">
          <div>
            <h2>{destination.name}</h2>
            <p>{destination.state}</p>
          </div>
          <StarRating rating={destination.rating} />
        </div>
        <p className="destination-card-description">{destination.shortDescription}</p>
        <div className="destination-card-footer">
          <span>From <strong>{formatPrice(destination.startingPrice)}</strong></span>
          <span className="destination-card-link">Discover <span aria-hidden="true">↗</span></span>
        </div>
      </Link>
    </article>
  );
}
