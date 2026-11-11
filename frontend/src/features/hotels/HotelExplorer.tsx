"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Property, PropertyType } from "@/src/types/models";
import { propertyService } from "@/src/services/property.service";
import PropertyCard from "@/src/components/cards/PropertyCard";
import EmptyState from "@/src/components/common/EmptyState";

const PROPERTY_TYPES: ("All" | PropertyType)[] = [
  "All",
  "hotel",
  "resort",
  "villa",
  "homestay",
  "cottage",
  "apartment",
  "heritage",
  "other",
];

const AMENITY_OPTIONS = [
  "Free High-Speed WiFi",
  "Swimming Pool",
  "Air Conditioning",
  "Complimentary Breakfast",
  "Free Parking",
  "Mountain View",
  "Sea View",
  "Pet Friendly",
];

export default function HotelExplorer() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState<"All" | PropertyType>("All");
  const [selectedCity, setSelectedCity] = useState("All");
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [minGuests, setMinGuests] = useState<number>(1);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sort, setSort] = useState<"recommended" | "price-low" | "price-high" | "capacity">("recommended");

  useEffect(() => {
    let isMounted = true;
    async function loadProperties() {
      setLoading(true);
      setError(null);
      try {
        const res = await propertyService.searchProperties();
        if (isMounted) {
          setProperties(res.properties || []);
        }
      } catch {
        if (isMounted) {
          setError("Unable to load hotels at this time. Please check back shortly.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    void loadProperties();
    return () => {
      isMounted = false;
    };
  }, []);

  // Compute unique cities available
  const availableCities = useMemo(() => {
    const set = new Set<string>();
    properties.forEach((p) => {
      const city = p.location?.city || p.city;
      if (city) set.add(city);
    });
    return Array.from(set).sort();
  }, [properties]);

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return properties
      .filter((p) => {
        const city = p.location?.city || p.city || "";
        const state = p.location?.state || p.state || "";
        const address = p.location?.address || p.address || "";
        const guestLimit = p.capacity?.maxGuests ?? p.maxGuests ?? 2;

        // Text match
        if (query) {
          const text = [
            p.name,
            city,
            state,
            address,
            p.description,
            p.propertyType,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!text.includes(query)) return false;
        }

        // Property Type
        if (selectedType !== "All" && p.propertyType !== selectedType) {
          return false;
        }

        // City
        if (selectedCity !== "All" && city !== selectedCity) {
          return false;
        }

        // Max price
        if (maxPrice > 0 && p.pricePerDay > maxPrice) {
          return false;
        }

        // Capacity
        if (guestLimit < minGuests) {
          return false;
        }

        // Amenities
        if (selectedAmenities.length > 0) {
          const hasAllSelected = selectedAmenities.every((amenity) =>
            p.amenities?.some((a) => a.toLowerCase().includes(amenity.toLowerCase()))
          );
          if (!hasAllSelected) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const capA = a.capacity?.maxGuests ?? a.maxGuests ?? 2;
        const capB = b.capacity?.maxGuests ?? b.maxGuests ?? 2;
        if (sort === "price-low") return a.pricePerDay - b.pricePerDay;
        if (sort === "price-high") return b.pricePerDay - a.pricePerDay;
        if (sort === "capacity") return capB - capA;
        return 0; // default order
      });
  }, [properties, search, selectedType, selectedCity, maxPrice, minGuests, selectedAmenities, sort]);

  const resetFilters = () => {
    setSearch("");
    setSelectedType("All");
    setSelectedCity("All");
    setMaxPrice(0);
    setMinGuests(1);
    setSelectedAmenities([]);
    setSort("recommended");
  };

  return (
    <section className="platform-container guide-explorer" aria-labelledby="hotel-results-heading">
      {/* Top Banner / Owner CTA */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          padding: "16px 24px",
          marginBottom: "28px",
          background: "linear-gradient(135deg, #173D32 0%, #204C3E 100%)",
          color: "#fff",
          borderRadius: "8px",
        }}
      >
        <div>
          <h2 style={{ margin: "0 0 4px 0", fontSize: "18px", color: "#F5F0E6", fontFamily: "var(--font-playfair, Georgia, serif)" }}>
            Own a boutique hotel, homestay, or heritage estate?
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "rgba(245, 240, 230, 0.8)" }}>
            List your stay on Ghomoo to connect with discerning, mindful travellers across the globe.
          </p>
        </div>
        <Link
          href="/list-your-hotel"
          className="platform-button"
          style={{
            background: "#E88A43",
            color: "#ffffff",
            padding: "9px 18px",
            fontSize: "13px",
            whiteSpace: "nowrap",
            border: "none",
          }}
        >
          List your hotel ↗
        </Link>
      </div>

      {/* Search Input */}
      <form
        className="experience-search-form guide-search-form"
        onSubmit={(e) => e.preventDefault()}
        role="search"
      >
        <label className="sr-only" htmlFor="hotel-search">
          Search hotels, stays, and cities
        </label>
        <span className="destination-search-icon" aria-hidden="true">
          ⌕
        </span>
        <input
          id="hotel-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by hotel name, city, state, or property type…"
        />
        {search ? (
          <button type="button" className="destination-search-clear" onClick={() => setSearch("")}>
            Clear
          </button>
        ) : null}
      </form>

      {/* Filter Bar */}
      <div className="guide-filter-bar" aria-label="Hotel filters" style={{ flexWrap: "wrap" }}>
        <label className="platform-field-label" htmlFor="hotel-type">
          Property Type
          <select
            id="hotel-type"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as "All" | PropertyType)}
          >
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type === "All" ? "All property types" : type.charAt(0).toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>
        </label>

        <label className="platform-field-label" htmlFor="hotel-city">
          City / Region
          <select
            id="hotel-city"
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
          >
            <option value="All">All destinations</option>
            {availableCities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </label>

        <label className="platform-field-label" htmlFor="hotel-guests">
          Guests
          <select
            id="hotel-guests"
            value={minGuests}
            onChange={(e) => setMinGuests(Number(e.target.value))}
          >
            <option value={1}>1+ guests</option>
            <option value={2}>2+ guests</option>
            <option value={4}>4+ guests</option>
            <option value={6}>6+ guests</option>
            <option value={8}>8+ guests</option>
          </select>
        </label>

        <label className="platform-field-label" htmlFor="hotel-sort">
          Sort by
          <select
            id="hotel-sort"
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as "recommended" | "price-low" | "price-high" | "capacity")
            }
          >
            <option value="recommended">Featured / Recommended</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="capacity">Most Spacious</option>
          </select>
        </label>
      </div>

      {/* Amenities Pill Bar */}
      <div style={{ margin: "16px 0 24px 0" }}>
        <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--platform-forest, #173D32)", marginRight: "12px" }}>
          Filter by amenities:
        </span>
        <div style={{ display: "inline-flex", flexWrap: "wrap", gap: "8px", verticalAlign: "middle" }}>
          {AMENITY_OPTIONS.map((amenity) => {
            const isSelected = selectedAmenities.includes(amenity);
            return (
              <button
                key={amenity}
                type="button"
                onClick={() => toggleAmenity(amenity)}
                style={{
                  padding: "5px 12px",
                  fontSize: "12px",
                  borderRadius: "20px",
                  border: isSelected ? "1px solid #173D32" : "1px solid var(--platform-line, #ddd)",
                  background: isSelected ? "#173D32" : "var(--platform-card, #fff)",
                  color: isSelected ? "#ffffff" : "var(--platform-body, #333)",
                  cursor: "pointer",
                  transition: "all 150ms ease",
                }}
              >
                {isSelected ? `✓ ${amenity}` : `+ ${amenity}`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Header */}
      <div className="destination-results-header guide-results-header">
        <div>
          <span className="platform-eyebrow">Verified stays across India</span>
          <h2 id="hotel-results-heading">
            {loading ? "Searching verified stays…" : `${filtered.length} properties available`}
          </h2>
        </div>
        {(search || selectedType !== "All" || selectedCity !== "All" || minGuests > 1 || selectedAmenities.length > 0) && (
          <button
            type="button"
            className="platform-button platform-button-secondary"
            onClick={resetFilters}
            style={{ fontSize: "12px", padding: "6px 12px" }}
          >
            Reset all filters
          </button>
        )}
      </div>

      {/* Loading state */}
      {loading && (
        <div style={{ padding: "60px 20px", textAlign: "center", color: "#666" }}>
          <div className="status-indicator-spinner" style={{ margin: "0 auto 16px auto" }} />
          <p>Discovering verified properties…</p>
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div style={{ padding: "30px", background: "#fdf2f0", border: "1px solid #fad2cf", color: "#9b2c1f", borderRadius: "6px", margin: "20px 0" }}>
          <p style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      {/* Grid of properties */}
      {!loading && !error && filtered.length > 0 && (
        <div className="guide-card-grid-platform">
          {filtered.map((property) => (
            <PropertyCard key={property._id} property={property} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          title="No properties match your current filters"
          description="Try adjusting your destination, amenities, or capacity filters to explore more stays."
          actionLabel="Clear all filters"
          onAction={resetFilters}
        />
      )}
    </section>
  );
}
