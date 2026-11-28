import { engineKeys } from "@/lib/config";
import { fetchJson } from "@/lib/http";
import { googleRankScore, listingScore, overallLocalScore, reviewGapScore, websiteHealthScore } from "@/lib/seo/score";
import { placePosition, readSerpPlaces } from "@/lib/seo/serp";
import type { LocalSeo, RankRow, SpyCompetitor } from "@/lib/seo/types";
import type { AuditInput, ListingProfile, WebsiteAudit } from "@/lib/types";

function serpKey(): string | undefined {
  return engineKeys().serpapi;
}

async function search(engine: "google" | "google_maps", query: string, key: string) {
  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", engine);
  url.searchParams.set("q", query);
  url.searchParams.set("api_key", key);
  return readSerpPlaces(await fetchJson(url.toString(), { method: "GET" }));
}

export async function loadLiveLocal(
  input: AuditInput,
  chatgpt: number | null,
  website: WebsiteAudit | null,
  listings: ListingProfile[],
): Promise<LocalSeo | null> {
  const key = serpKey();
  if (!key) return null;
  const queries = [
    `best ${input.category} in ${input.city}`,
    `top rated ${input.category} ${input.city}`,
    `${input.category} near ${input.city}`,
  ];
  const ranks: RankRow[] = [];
  const reviewPool = new Map<string, { name: string; rating: number; count: number }>();
  for (const query of queries) {
    try {
      const [web, maps] = await Promise.all([
        search("google", query, key).catch(() => []),
        search("google_maps", query, key).catch(() => []),
      ]);
      for (const place of maps.slice(0, 5)) {
        if (place.rating == null || place.reviews == null) continue;
        reviewPool.set(place.name.toLowerCase(), { name: place.name, rating: place.rating, count: place.reviews });
      }
      const leaders = maps
        .filter((place) => !place.name.toLowerCase().includes(input.businessName.toLowerCase()))
        .slice(0, 3)
        .map((place) => place.name);
      ranks.push({
        query,
        searchPosition: placePosition(web, input.businessName),
        mapsPosition: placePosition(maps, input.businessName),
        leaders,
      });
    } catch {
      ranks.push({ query, searchPosition: null, mapsPosition: null, leaders: [] });
    }
  }
  const competitors = [...reviewPool.values()]
    .filter((row) => !row.name.toLowerCase().includes(input.businessName.toLowerCase()))
    .slice(0, 3);
  const own = [...reviewPool.values()].find((row) => row.name.toLowerCase().includes(input.businessName.toLowerCase())) ?? {
    name: input.businessName,
    rating: 0,
    count: 0,
  };
  const googleListing = listings.find((listing) => listing.platform === "google");
  const yelp = listings.find((listing) => listing.platform === "yelp");
  const nap = [
    {
      field: "Name" as const,
      website: input.businessName,
      google: googleListing?.name ?? "Not found",
      yelp: yelp?.found ? yelp.name ?? input.businessName : "Not listed",
      consistent: Boolean(googleListing?.found && yelp?.found),
    },
    {
      field: "Phone" as const,
      website: "See the website",
      google: googleListing?.phone ?? "Not found",
      yelp: yelp?.phone ?? "Not listed",
      consistent: Boolean(googleListing?.phone && yelp?.phone && googleListing.phone === yelp.phone),
    },
    {
      field: "Address" as const,
      website: "See the website",
      google: googleListing?.address ?? "Not found",
      yelp: yelp?.address ?? "Not listed",
      consistent: Boolean(googleListing?.address && yelp?.address && googleListing.address === yelp.address),
    },
  ];
  const passed = website?.checks.filter((check) => check.passed).length ?? 0;
  const total = website?.checks.length ?? 0;
  const google = googleRankScore(ranks);
  const reviews = reviewGapScore(own, competitors);
  const site = website ? websiteHealthScore(website.performanceScore, passed, total) : null;
  const listingsScore = listingScore(nap);
  const spyCompetitors: SpyCompetitor[] = competitors.map((row, index) => ({
    name: row.name,
    mapsRank: index + 1,
    searchRank: ranks[0]?.leaders.indexOf(row.name) >= 0 ? ranks[0].leaders.indexOf(row.name) + 1 : null,
    rating: row.rating,
    reviewCount: row.count,
    reviewVelocity: "Not measured on this pass",
    keywords: queries.slice(0, 2),
    website: "Not measured on this pass",
    performanceScore: 0,
    servicePages: 0,
    schema: false,
    faq: false,
    blog: false,
    listings: ["Google"],
    chatgpt: false,
  }));
  return {
    ranks,
    reviews: { business: own, competitors },
    nap,
    sections: {
      google,
      reviews,
      website: site,
      listings: listingsScore,
      chatgpt,
      overall: overallLocalScore({ google, reviews, website: site, listings: listingsScore, chatgpt }),
    },
    spy: {
      teaser: competitors[0]
        ? `${competitors[0].name} has ${competitors[0].count} Google reviews. ${input.businessName} has ${own.count}.`
        : "Competitor reviews were not returned for this search.",
      competitors: spyCompetitors,
      gaps: competitors[0]
        ? [{ theyHave: `${competitors[0].count} Google reviews`, youDont: `${own.count} Google reviews` }]
        : [],
      moves: [
        { title: "Match the review count of the business in the map pack", detail: "Ask recent customers for a Google review that names the service and the city." },
      ],
    },
  };
}
