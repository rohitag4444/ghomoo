"use client";

import { useMemo, useState } from "react";
import type { Experience, ExperienceCategory, ExperienceDifficulty } from "@/src/types/models";
import { experienceCategories, experienceSortOptions } from "@/src/data/experiences";
import ExperienceCard from "@/src/components/cards/ExperienceCard";
import EmptyState from "@/src/components/common/EmptyState";

interface ExperienceExplorerProps {
  experiences: Experience[];
}

const initialFilters = {
  category: "all" as ExperienceCategory | "all",
  price: "all",
  duration: "all" as "all" | "short" | "half-day" | "full-day",
  rating: "all",
  sort: "popular" as "popular" | "price-low" | "price-high" | "rating",
};

export default function ExperienceExplorer({ experiences }: ExperienceExplorerProps) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [visibleCount, setVisibleCount] = useState(6);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matches = experiences.filter((experience) => {
      const searchText = [experience.title, experience.location, experience.city, experience.state, experience.shortDescription]
        .join(" ")
        .toLowerCase();
      const durationMatches = filters.duration === "all"
        || (filters.duration === "short" && experience.durationMinutes <= 180)
        || (filters.duration === "half-day" && experience.durationMinutes > 180 && experience.durationMinutes <= 300)
        || (filters.duration === "full-day" && experience.durationMinutes > 300);
      const priceMatches = filters.price === "all"
        || (filters.price === "under-1500" && experience.price < 1500)
        || (filters.price === "1500-2200" && experience.price >= 1500 && experience.price <= 2200)
        || (filters.price === "over-2200" && experience.price > 2200);
      const ratingMatches = filters.rating === "all" || experience.rating >= Number(filters.rating);

      return (
        (!query || searchText.includes(query))
        && (filters.category === "all" || experience.category === filters.category)
        && durationMatches
        && priceMatches
        && ratingMatches
      );
    });

    return [...matches].sort((a, b) => {
      switch (filters.sort) {
        case "price-low": return a.price - b.price;
        case "price-high": return b.price - a.price;
        case "rating": return b.rating - a.rating;
        default: return b.popularityScore - a.popularityScore;
      }
    });
  }, [experiences, filters, search]);

  const displayed = filtered.slice(0, visibleCount);
  const hasFilters = search.trim() || filters.category !== "all" || filters.price !== "all" || filters.duration !== "all" || filters.rating !== "all" || filters.sort !== "popular";

  function updateFilters(next: typeof initialFilters) {
    setFilters(next);
    setVisibleCount(6);
  }

  function resetFilters() {
    setSearch("");
    updateFilters(initialFilters);
  }

  return (
    <section className="platform-container experience-explorer" aria-labelledby="experience-results-heading">
      <div className="experience-search-row">
        <form className="experience-search-form" onSubmit={(event) => event.preventDefault()} role="search">
          <label className="sr-only" htmlFor="experience-search">Search experiences</label>
          <span className="destination-search-icon" aria-hidden="true">⌕</span>
          <input id="experience-search" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setVisibleCount(6); }} placeholder="Search by experience, city, or feeling" />
          {search ? <button type="button" className="destination-search-clear" onClick={() => setSearch("")}>Clear</button> : null}
        </form>
        <p className="destination-search-note">The places you remember are usually the ones you felt.</p>
      </div>

      <div className="experience-filter-bar" aria-label="Experience filters">
        <label className="platform-field-label" htmlFor="experience-category">Category
          <select id="experience-category" value={filters.category} onChange={(event) => updateFilters({ ...filters, category: event.target.value as typeof filters.category })}>
            {experienceCategories.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="platform-field-label" htmlFor="experience-price">Price
          <select id="experience-price" value={filters.price} onChange={(event) => updateFilters({ ...filters, price: event.target.value })}>
            <option value="all">Any price</option><option value="under-1500">Under ₹1,500</option><option value="1500-2200">₹1,500–₹2,200</option><option value="over-2200">Over ₹2,200</option>
          </select>
        </label>
        <label className="platform-field-label" htmlFor="experience-duration">Duration
          <select id="experience-duration" value={filters.duration} onChange={(event) => updateFilters({ ...filters, duration: event.target.value as typeof filters.duration })}>
            <option value="all">Any duration</option><option value="short">Up to 3 hours</option><option value="half-day">3–5 hours</option><option value="full-day">More than 5 hours</option>
          </select>
        </label>
        <label className="platform-field-label" htmlFor="experience-rating">Rating
          <select id="experience-rating" value={filters.rating} onChange={(event) => updateFilters({ ...filters, rating: event.target.value })}>
            <option value="all">Any rating</option><option value="4.8">4.8 and above</option><option value="4.7">4.7 and above</option><option value="4.5">4.5 and above</option>
          </select>
        </label>
        <label className="platform-field-label" htmlFor="experience-sort">Sort by
          <select id="experience-sort" value={filters.sort} onChange={(event) => updateFilters({ ...filters, sort: event.target.value as typeof filters.sort })}>
            {experienceSortOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>

      <div className="destination-results-header experience-results-header">
        <div><span className="platform-eyebrow">More than sightseeing</span><h2 id="experience-results-heading">{filtered.length} ways to go deeper</h2></div>
      </div>

      {displayed.length ? (
        <div className="experience-card-grid-platform">
          {displayed.map((experience) => <ExperienceCard key={experience.id} experience={experience} />)}
        </div>
      ) : (
        <EmptyState title="No experience matches that route" description="Try a broader search or clear one of the filters to see more local ways to travel." actionLabel="Reset filters" onAction={resetFilters} />
      )}

      <div className="experience-list-footer">
        {visibleCount < filtered.length ? <button type="button" className="platform-button platform-button-secondary" onClick={() => setVisibleCount((count) => count + 6)}>Load more experiences <span aria-hidden="true">↓</span></button> : null}
        {hasFilters ? <button type="button" className="platform-text-button" onClick={resetFilters}>Reset all filters <span aria-hidden="true">↗</span></button> : null}
      </div>
    </section>
  );
}

export type { ExperienceDifficulty };
