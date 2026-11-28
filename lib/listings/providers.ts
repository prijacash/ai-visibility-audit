import { engineKeys, getListingProviderId, readEnv } from "@/lib/config";
import { fetchJson } from "@/lib/http";
import {
  readOutscraperMaps,
  readOutscraperYelp,
  readSerpApiMaps,
  readSerpApiYelp,
  unavailableListing,
} from "@/lib/listings/read";
import type { AuditInput, ListingProfile } from "@/lib/types";

export type ListingProvider = {
  id: string;
  lookup(input: AuditInput): Promise<ListingProfile[]>;
};

function searchQuery(input: AuditInput): string {
  return `${input.businessName} ${input.city}`;
}

async function serpapiLookup(input: AuditInput): Promise<ListingProfile[]> {
  const key = engineKeys().serpapi;
  if (!key) {
    return [
      unavailableListing("google", "SERPAPI_KEY is not set."),
      unavailableListing("yelp", "SERPAPI_KEY is not set."),
    ];
  }
  const maps = new URL("https://serpapi.com/search.json");
  maps.searchParams.set("engine", "google_maps");
  maps.searchParams.set("q", searchQuery(input));
  maps.searchParams.set("type", "search");
  maps.searchParams.set("api_key", key);

  const yelp = new URL("https://serpapi.com/search.json");
  yelp.searchParams.set("engine", "yelp");
  yelp.searchParams.set("find_desc", `${input.businessName} ${input.category}`);
  yelp.searchParams.set("find_loc", input.city);
  yelp.searchParams.set("api_key", key);

  const [googleResult, yelpResult] = await Promise.all([
    fetchJson(maps.toString(), { method: "GET" }).then(readSerpApiMaps).catch((error: unknown) =>
      unavailableListing("google", error instanceof Error ? error.message : "SerpApi Google lookup failed."),
    ),
    fetchJson(yelp.toString(), { method: "GET" }).then(readSerpApiYelp).catch((error: unknown) =>
      unavailableListing("yelp", error instanceof Error ? error.message : "SerpApi Yelp lookup failed."),
    ),
  ]);
  return [googleResult, yelpResult];
}

async function outscraperLookup(input: AuditInput): Promise<ListingProfile[]> {
  const key = engineKeys().outscraper;
  if (!key) {
    return [
      unavailableListing("google", "OUTSCRAPER_API_KEY is not set."),
      unavailableListing("yelp", "OUTSCRAPER_API_KEY is not set."),
    ];
  }
  const headers = { "X-API-KEY": key };
  const maps = new URL("https://api.app.outscraper.com/maps/search-v3");
  maps.searchParams.set("query", searchQuery(input));
  maps.searchParams.set("limit", "1");
  maps.searchParams.set("async", "false");

  const yelp = new URL("https://api.app.outscraper.com/yelp-search");
  yelp.searchParams.set("query", `${input.businessName} ${input.category}, ${input.city}`);
  yelp.searchParams.set("limit", "1");
  yelp.searchParams.set("async", "false");

  const [googleResult, yelpResult] = await Promise.all([
    fetchJson(maps.toString(), { method: "GET", headers })
      .then(readOutscraperMaps)
      .catch((error: unknown) =>
        unavailableListing(
          "google",
          error instanceof Error ? error.message : "Outscraper Google lookup failed.",
        ),
      ),
    fetchJson(yelp.toString(), { method: "GET", headers })
      .then(readOutscraperYelp)
      .catch((error: unknown) =>
        unavailableListing(
          "yelp",
          error instanceof Error ? error.message : "Outscraper Yelp lookup failed.",
        ),
      ),
  ]);
  return [googleResult, yelpResult];
}

export function resolveListingProvider(): ListingProvider {
  const id = getListingProviderId();
  if (id === "serpapi") return { id, lookup: serpapiLookup };
  if (id === "outscraper") return { id, lookup: outscraperLookup };
  if (id === "demo") {
    return {
      id,
      lookup: async () => {
        throw new Error("Demo listings are served from fixtures, not this provider.");
      },
    };
  }
  const forced = readEnv("LISTING_PROVIDER");
  const note = forced
    ? `Listing provider "${forced}" is not configured.`
    : "No listing provider is configured. Set SERPAPI_KEY or OUTSCRAPER_API_KEY.";
  return {
    id: "unconfigured",
    lookup: async () => [unavailableListing("google", note), unavailableListing("yelp", note)],
  };
}
