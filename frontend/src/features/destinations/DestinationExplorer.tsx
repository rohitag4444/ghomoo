"use client";

import { useMemo, useState } from "react";
import type { Destination, DestinationCategory, PriceLevel, TravelType } from "@/src/types/models";
import { destinationSortOptions } from "@/src/data/destinations";
import DestinationCard from "@/src/components/cards/DestinationCard";
import EmptyState from "@/src/components/common/EmptyState";
import DestinationFilters, {
  type DestinationFiltersValue,
} from "@/src/components/destinations/DestinationFilters";

interface DestinationExplorerProps {
  destinations: Destination[];
}

const initialFilters: DestinationFiltersValue = {
  category: "all",
  travelType: "all",
  priceLevel: "all",
  sort: "popular",
};

export default function DestinationExplorer({ destinations }: DestinationExplorerProps) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(initialFilters);

  const filteredDestinations = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matches = destinations.filter((destination) => {
      const searchableText = [
        destination.name,
        destination.city,
        destination.state,
        destination.region,
        destination.country,
      ]
        .join(" ")
        .toLowerCase();

      return (
        (!query || searchableText.includes(query)) &&
        (filters.category === "all" || destination.category === filters.category) &&
        (filters.travelType === "all" || destination.travelTypes.includes(filters.travelType)) &&
        (filters.priceLevel === "all" || destination.priceLevel === filters.priceLevel)
      );
    });

    return [...matches].sort((a, b) => {
      switch (filters.sort) {
        case "price-low":
          return a.startingPrice - b.startingPrice;
        case "price-high":
          return b.startingPrice - a.startingPrice;
        case "name":
          return a.name.localeCompare(b.name);
        case "popular":
        default:
          return b.popularityScore - a.popularityScore;
      }
    });
  }, [destinations, filters, search]);

  function resetFilters() {
    setSearch("");
    setFilters(initialFilters);
  }

  const hasActiveFilters =
    search.trim().length > 0 ||
    filters.category !== "all" ||
    filters.travelType !== "all" ||
    filters.priceLevel !== "all" ||
    filters.sort !== "popular";

  return (
    <section className="platform-container destination-explorer" aria-labelledby="destination-results-heading">
      <div className="destination-search-row">
        <form
          className="destination-search-form"
          onSubmit={(event) => event.preventDefault()}
          role="search"
        >
          <label className="sr-only" htmlFor="destination-search">Search destinations</label>
          <span className="destination-search-icon" aria-hidden="true">⌕</span>
          <input
            id="destination-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by city, state, or destination"
          />
          {search ? (
            <button className="destination-search-clear" type="button" onClick={() => setSearch("")}>
              Clear
            </button>
          ) : null}
        </form>
        <p className="destination-search-note">Curated places, local context, and room to wander.</p>
      </div>

      <div className="destination-explorer-layout">
        <DestinationFilters
          value={filters}
          resultCount={filteredDestinations.length}
          onChange={setFilters}
        />

        <div className="destination-results" id="destination-grid">
          <div className="destination-results-header">
            <div>
              <span className="platform-eyebrow">The good kind of lost</span>
              <h2 id="destination-results-heading">
                {filteredDestinations.length} {filteredDestinations.length === 1 ? "place" : "places"} to begin
              </h2>
            </div>
            <label className="destination-sort-mobile" htmlFor="destination-sort-mobile">
              <span className="sr-only">Sort destinations</span>
              <select
                id="destination-sort-mobile"
                value={filters.sort}
                onChange={(event) => setFilters({ ...filters, sort: event.target.value as DestinationFiltersValue["sort"] })}
              >
                {destinationSortOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
          </div>

          {filteredDestinations.length ? (
            <div className="destination-card-grid">
              {filteredDestinations.map((destination) => (
                <DestinationCard key={destination.id} destination={destination} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="That trail is still unfolding"
              description="Try a wider search or clear a filter to see more of the collection."
              actionLabel="Reset filters"
              onAction={resetFilters}
            />
          )}

          {hasActiveFilters ? (
            <button className="platform-text-button" type="button" onClick={resetFilters}>
              Reset all filters <span aria-hidden="true">↗</span>
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export type { DestinationCategory, PriceLevel, TravelType };
