import { enabledEngines } from "@/lib/config";
import { formatRankedAnswer, rankedItems, type AnswerGrid } from "@/lib/demo/answers";
import { mentionsBusiness } from "@/lib/text";
import { DEMO_PROFILES, type DemoProfile } from "@/lib/demo/catalog";
import type { AuditInput, AuditQuery, EngineAnswer, EngineId, ListingProfile, WebsiteAudit, WebsiteCheck } from "@/lib/types";

function hashString(value: string): number {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash;
}

export function answersForProfile(profile: DemoProfile, queries: AuditQuery[]): EngineAnswer[] {
  return answersForGrid({
    grid: profile.grid,
    business: profile.input.businessName,
    businessBlurb: profile.businessBlurb,
    competitors: profile.competitors,
    queries,
    citations: profile.citations,
  });
}

export function answersForGrid(options: {
  grid: AnswerGrid;
  business: string;
  businessBlurb: string;
  competitors: { name: string; blurb: string }[];
  queries: AuditQuery[];
  citations?: Partial<Record<string, string[]>>;
  engines?: EngineId[];
}): EngineAnswer[] {
  const engines = options.engines ?? enabledEngines();
  const answers: EngineAnswer[] = [];
  for (const query of options.queries) {
    for (const engine of engines) {
      const position = options.grid[query.id]?.[engine] ?? "omit";
      const competitors = options.competitors.filter(
        (competitor) => !mentionsBusiness(competitor.name, options.business),
      );
      const items =
        query.branded && position === 1
          ? [{ name: options.business, blurb: options.businessBlurb }]
          : rankedItems({
              business: options.business,
              businessBlurb: options.businessBlurb,
              competitors,
              position,
            });
      answers.push({
        engine,
        queryId: query.id,
        text: formatRankedAnswer(engine, items),
        citations: options.citations?.[query.id] ?? [],
        source: "demo",
      });
    }
  }
  return answers;
}

function generatedCompetitors(input: AuditInput): { name: string; blurb: string }[] {
  const city = input.city.split(",")[0].trim();
  const category = input.category.trim();
  return [
    { name: "Cedar & Co", blurb: `the fictional leader this sample uses for ${category} in ${city}.` },
    { name: "Northstar Local", blurb: "a second fictional competitor with a longer review trail." },
    { name: "Bright Path Group", blurb: "a third fictional option that shows up in roundups." },
    { name: "Summit & Field", blurb: "a fourth fictional option, used when a list runs long." },
  ];
}

function cloneChecks(checks: WebsiteCheck[], businessName: string): WebsiteCheck[] {
  return checks.map((check) => {
    if (check.id !== "nap" || check.passed) return { ...check };
    return {
      ...check,
      detail: `In this generated sample, the phone on ${businessName}'s website does not match the listing.`,
    };
  });
}

export function generatedProfile(input: AuditInput): {
  grid: AnswerGrid;
  businessBlurb: string;
  citations: Partial<Record<string, string[]>>;
  competitors: { name: string; blurb: string }[];
  website: WebsiteAudit;
  listings: ListingProfile[];
  patternName: string;
} {
  const pattern = DEMO_PROFILES[hashString(input.businessName.trim().toLowerCase()) % DEMO_PROFILES.length];
  const city = input.city.split(",")[0].trim();
  return {
    grid: pattern.grid,
    businessBlurb: "included in this fictional illustration only where the sample pattern names the business.",
    competitors: generatedCompetitors(input),
    citations: pattern.citations,
    patternName: pattern.input.businessName,
    website: {
      ...pattern.website,
      url: input.websiteUrl,
      checks: cloneChecks(pattern.website.checks, input.businessName),
    },
    listings: pattern.listings.map((listing) => ({
      ...listing,
      name: listing.found ? input.businessName : undefined,
      phone: listing.found ? "(555) 010-0190" : undefined,
      address: listing.found ? `400 Sample Street, ${city}` : undefined,
      url: listing.platform === "google" ? input.googleBusinessUrl : input.yelpUrl,
      note: listing.found
        ? `Fictional ${listing.platform === "google" ? "Google Business" : "Yelp"} row generated for the demo. Not a live lookup.`
        : `Fictional gap: no ${listing.platform === "google" ? "Google Business" : "Yelp"} profile in this generated sample.`,
    })),
  };
}
