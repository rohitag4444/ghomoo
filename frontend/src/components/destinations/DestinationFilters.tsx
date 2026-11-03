"use client";

import type { DestinationCategory, PriceLevel, TravelType } from "@/src/types/models";
import { destinationCategories, priceLevels, travelTypes } from "@/src/data/destinations";

export interface DestinationFiltersValue {
  category: DestinationCategory | "all";
  travelType: TravelType | "all";
  priceLevel: PriceLevel | "all";
  sort: "popular" | "price-low" | "price-high" | "name";
}

interface DestinationFiltersProps {
  value: DestinationFiltersValue;
  onChange: (value: DestinationFiltersValue) => void;
  resultCount: number;
}

export default function DestinationFilters({ value, onChange, resultCount }: DestinationFiltersProps) {
  return (
    <aside className="destination-filters" aria-label="Destination filters">
      <div className="destination-filters-heading">
        <div>
          <span className="platform-eyebrow">Refine your route</span>
          <h2>Find your kind of place</h2>
        </div>
        <span className="filter-result-count">{resultCount} places</span>
      </div>

      <label className="platform-field-label" htmlFor="destination-category">
        What calls you?
        <select
          id="destination-category"
          value={value.category}
          onChange={(event) => onChange({ ...value, category: event.target.value as DestinationFiltersValue["category"] })}
        >
          {destinationCategories.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>

      <label className="platform-field-label" htmlFor="destination-travel-type">
        Travel style
        <select
          id="destination-travel-type"
          value={value.travelType}
          onChange={(event) => onChange({ ...value, travelType: event.target.value as DestinationFiltersValue["travelType"] })}
        >
          {travelTypes.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>

      <label className="platform-field-label" htmlFor="destination-price">
        Budget
        <select
          id="destination-price"
          value={value.priceLevel}
          onChange={(event) => onChange({ ...value, priceLevel: event.target.value as DestinationFiltersValue["priceLevel"] })}
        >
          {priceLevels.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>

      <label className="platform-field-label" htmlFor="destination-sort">
        Sort by
        <select
          id="destination-sort"
          value={value.sort}
          onChange={(event) => onChange({ ...value, sort: event.target.value as DestinationFiltersValue["sort"] })}
        >
          <option value="popular">Most popular</option>
          <option value="price-low">Price: low to high</option>
          <option value="price-high">Price: high to low</option>
          <option value="name">Name: A to Z</option>
        </select>
      </label>
    </aside>
  );
}
