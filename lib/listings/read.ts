import type { ListingProfile } from "@/lib/types";

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function readSerpApiMaps(payload: unknown): ListingProfile {
  const record = asRecord(payload);
  const results = record?.local_results ?? record?.place_results;
  const first = Array.isArray(results) ? asRecord(results[0]) : asRecord(results);
  if (!first) {
    return {
      platform: "google",
      source: "serpapi",
      found: false,
      note: "SerpApi returned no Google Maps result for this search.",
    };
  }
  return {
    platform: "google",
    source: "serpapi",
    found: true,
    name: asString(first.title) ?? asString(first.name),
    rating: asNumber(first.rating),
    reviewCount: asNumber(first.reviews) ?? asNumber(first.reviews_count),
    url: asString(first.website) ?? asString(first.link),
    phone: asString(first.phone),
    address: asString(first.address),
    note: "Public Google Maps result via the SerpApi adapter.",
  };
}

export function readSerpApiYelp(payload: unknown): ListingProfile {
  const record = asRecord(payload);
  const results = record?.organic_results;
  const first = Array.isArray(results) ? asRecord(results[0]) : null;
  if (!first) {
    return {
      platform: "yelp",
      source: "serpapi",
      found: false,
      note: "SerpApi returned no Yelp result for this search.",
    };
  }
  return {
    platform: "yelp",
    source: "serpapi",
    found: true,
    name: asString(first.title),
    rating: asNumber(first.rating),
    reviewCount: asNumber(first.reviews),
    url: asString(first.link),
    phone: asString(first.phone),
    address: asString(first.address) ?? asString(first.neighborhoods),
    note: "Public Yelp result via the SerpApi adapter.",
  };
}

function firstOutscraperRow(payload: unknown): Record<string, unknown> | null {
  const record = asRecord(payload);
  const data = record?.data ?? payload;
  const outer = Array.isArray(data) ? data[0] : data;
  const row = Array.isArray(outer) ? outer[0] : outer;
  return asRecord(row);
}

export function readOutscraperMaps(payload: unknown): ListingProfile {
  const row = firstOutscraperRow(payload);
  const name = asString(row?.name) ?? asString(row?.title);
  if (!row || !name) {
    return {
      platform: "google",
      source: "outscraper",
      found: false,
      note: "Outscraper returned no Google Maps row for this search.",
    };
  }
  return {
    platform: "google",
    source: "outscraper",
    found: true,
    name,
    rating: asNumber(row.rating),
    reviewCount: asNumber(row.reviews) ?? asNumber(row.reviews_count),
    url: asString(row.site) ?? asString(row.website),
    phone: asString(row.phone),
    address: asString(row.full_address) ?? asString(row.address),
    note: "Public Google Maps row via the Outscraper adapter.",
  };
}

export function readOutscraperYelp(payload: unknown): ListingProfile {
  const row = firstOutscraperRow(payload);
  const name = asString(row?.name) ?? asString(row?.title);
  if (!row || !name) {
    return {
      platform: "yelp",
      source: "outscraper",
      found: false,
      note: "Outscraper returned no Yelp row for this search.",
    };
  }
  return {
    platform: "yelp",
    source: "outscraper",
    found: true,
    name,
    rating: asNumber(row.rating),
    reviewCount: asNumber(row.reviews) ?? asNumber(row.reviews_count),
    url: asString(row.company_url) ?? asString(row.url),
    phone: asString(row.phone),
    address: asString(row.address) ?? asString(row.full_address),
    note: "Public Yelp row via the Outscraper adapter.",
  };
}

export function unavailableListing(
  platform: ListingProfile["platform"],
  note: string,
): ListingProfile {
  return { platform, source: "unavailable", found: false, note };
}
