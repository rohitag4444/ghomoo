"use client";

import { useMemo, useState } from "react";
import type { Guide } from "@/src/types/models";
import { guideExpertise, guideLanguages, guideLocations, guideSortOptions } from "@/src/data/guides";
import GuideCard from "@/src/components/cards/GuideCard";
import EmptyState from "@/src/components/common/EmptyState";

interface GuideExplorerProps { guides: Guide[] }

export default function GuideExplorer({ guides }: GuideExplorerProps) {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All locations");
  const [language, setLanguage] = useState("All languages");
  const [expertise, setExpertise] = useState("All expertise");
  const [rating, setRating] = useState("all");
  const [sort, setSort] = useState("recommended");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...guides.filter((guide) => {
      const text = [guide.name, guide.city, guide.state, guide.shortIntro, ...guide.expertise, ...guide.specialties].join(" ").toLowerCase();
      return (!query || text.includes(query))
        && (location === "All locations" || guide.city === location)
        && (language === "All languages" || guide.languages.includes(language))
        && (expertise === "All expertise" || guide.expertise.includes(expertise))
        && (rating === "all" || guide.rating >= Number(rating));
    })].sort((a, b) => {
      if (sort === "rating") return b.rating - a.rating;
      if (sort === "price-low") return a.startingPrice - b.startingPrice;
      if (sort === "price-high") return b.startingPrice - a.startingPrice;
      return b.reviewCount - a.reviewCount;
    });
  }, [expertise, guides, language, location, rating, search, sort]);

  function reset() { setSearch(""); setLocation("All locations"); setLanguage("All languages"); setExpertise("All expertise"); setRating("all"); setSort("recommended"); }

  return (
    <section className="platform-container guide-explorer" aria-labelledby="guide-results-heading">
      <form className="experience-search-form guide-search-form" onSubmit={(event) => event.preventDefault()} role="search"><label className="sr-only" htmlFor="guide-search">Search guides</label><span className="destination-search-icon" aria-hidden="true">⌕</span><input id="guide-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by guide, city, or expertise" />{search ? <button type="button" className="destination-search-clear" onClick={() => setSearch("")}>Clear</button> : null}</form>
      <div className="guide-filter-bar" aria-label="Guide filters">
        <label className="platform-field-label" htmlFor="guide-location">Location<select id="guide-location" value={location} onChange={(event) => setLocation(event.target.value)}>{guideLocations.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="platform-field-label" htmlFor="guide-language">Language<select id="guide-language" value={language} onChange={(event) => setLanguage(event.target.value)}>{guideLanguages.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="platform-field-label" htmlFor="guide-expertise">Expertise<select id="guide-expertise" value={expertise} onChange={(event) => setExpertise(event.target.value)}>{guideExpertise.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="platform-field-label" htmlFor="guide-rating">Rating<select id="guide-rating" value={rating} onChange={(event) => setRating(event.target.value)}><option value="all">Any rating</option><option value="4.9">4.9 and above</option><option value="4.8">4.8 and above</option><option value="4.7">4.7 and above</option></select></label>
        <label className="platform-field-label" htmlFor="guide-sort">Sort by<select id="guide-sort" value={sort} onChange={(event) => setSort(event.target.value)}>{guideSortOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label>
      </div>
      <div className="destination-results-header guide-results-header"><div><span className="platform-eyebrow">The people behind the places</span><h2 id="guide-results-heading">{filtered.length} local guides</h2></div></div>
      {filtered.length ? <div className="guide-card-grid-platform">{filtered.map((guide) => <GuideCard key={guide.id} guide={guide} />)}</div> : <EmptyState title="No guide matches that search" description="Try another city, language, or area of expertise." actionLabel="Reset filters" onAction={reset} />}
    </section>
  );
}
