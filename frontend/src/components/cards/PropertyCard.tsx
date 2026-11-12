"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Property } from "@/src/types/models";
import { formatPrice } from "@/src/utils/format";
import {
  DEFAULT_HOTEL_COVER,
  getSafeHotelImageUrl,
} from "@/src/utils/image";

interface PropertyCardProps {
  property: Property;
}

export default function PropertyCard({ property }: PropertyCardProps) {
  const rawCandidate =
    property.photos && property.photos.length > 0
      ? property.photos[0]
      : property.images?.[0];

  const safeInitial = getSafeHotelImageUrl(rawCandidate);
  const [hasError, setHasError] = useState(false);
  const [prevCandidate, setPrevCandidate] = useState(rawCandidate);

  if (prevCandidate !== rawCandidate) {
    setPrevCandidate(rawCandidate);
    setHasError(false);
  }

  const coverImage = hasError ? DEFAULT_HOTEL_COVER : safeInitial;

  const city = property.location?.city || property.city || "India";
  const state = property.location?.state || property.state || "";
  const address =
    property.location?.address ||
    property.address ||
    `${city}${state ? `, ${state}` : ""}`;
  const maxGuests = property.capacity?.maxGuests ?? property.maxGuests ?? 2;
  const bedrooms = property.capacity?.bedrooms ?? 1;
  const bathrooms = property.capacity?.bathrooms ?? 1;

  return (
    <article className="guide-card-platform" style={{ display: "flex", flexDirection: "column" }}>
      <Link
        href={`/hotels/${property._id}`}
        className="guide-card-image-link"
        aria-label={`View stay details for ${property.name}`}
      >
        <div className="guide-card-image-wrap" style={{ position: "relative" }}>
          <Image
            src={coverImage}
            alt={property.name}
            fill
            sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 33vw"
            style={{ objectFit: "cover" }}
            onError={() => {
              if (!hasError) setHasError(true);
            }}
          />
          <span
            className="guide-card-location"
            style={{
              background: "rgba(23, 61, 50, 0.85)",
              color: "#fff",
              padding: "4px 10px",
              borderRadius: "4px",
              fontSize: "12px",
              letterSpacing: "0.02em",
            }}
          >
            {city}{state ? `, ${state}` : ""}
          </span>
          <span
            style={{
              position: "absolute",
              top: "12px",
              left: "12px",
              background: "#E88A43",
              color: "#ffffff",
              fontSize: "11px",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              padding: "3px 8px",
              borderRadius: "3px",
            }}
          >
            {property.propertyType}
          </span>
        </div>
      </Link>

      <div className="guide-card-body" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div className="guide-card-name-row" style={{ alignItems: "flex-start", marginBottom: "8px" }}>
          <div>
            <h2 style={{ fontSize: "19px", margin: "0 0 4px 0", fontFamily: "var(--font-playfair, Georgia, serif)" }}>
              <Link href={`/hotels/${property._id}`} style={{ color: "inherit", textDecoration: "none" }}>
                {property.name}
              </Link>
            </h2>
            <p style={{ margin: 0, fontSize: "13px", color: "var(--platform-muted, #666)", minHeight: "auto" }}>
              {address}
            </p>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "12px",
            fontSize: "12px",
            color: "var(--platform-muted, #555)",
            margin: "8px 0 12px 0",
          }}
        >
          <span>👥 {maxGuests} guests</span>
          <span>🛏️ {bedrooms} beds</span>
          <span>🚿 {bathrooms} baths</span>
        </div>

        {property.amenities && property.amenities.length > 0 && (
          <div className="guide-card-tags" style={{ marginBottom: "16px" }}>
            {property.amenities.slice(0, 3).map((amenity) => (
              <span key={amenity} style={{ fontSize: "11px" }}>{amenity}</span>
            ))}
            {property.amenities.length > 3 && (
              <span style={{ fontSize: "11px", background: "none", border: "1px dashed #ccc" }}>
                +{property.amenities.length - 3} more
              </span>
            )}
          </div>
        )}

        <div style={{ marginTop: "auto", borderTop: "1px solid var(--platform-line, #eee)", paddingTop: "12px" }}>
          <div className="guide-card-meta" style={{ marginBottom: "10px" }}>
            <span style={{ fontSize: "12px", color: "var(--platform-muted, #666)" }}>Nightly rate</span>
            <span style={{ fontSize: "16px" }}>
              <strong>{formatPrice(property.pricePerDay)}</strong> <small style={{ fontWeight: 400, fontSize: "12px" }}>/ night</small>
            </span>
          </div>

          <Link
            className="platform-button platform-button-primary"
            href={`/hotels/${property._id}`}
            style={{ display: "block", textAlign: "center", width: "100%", padding: "10px" }}
          >
            View stay <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
