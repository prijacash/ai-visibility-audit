import { ENGINE_LABELS, type EngineId, type EngineSummary, type Fix, type ListingProfile, type WebsiteAudit } from "@/lib/types";

const ENGINE_ORDER: EngineId[] = [
  "chatgpt",
  "google_aio",
  "perplexity",
  "gemini",
  "grok",
];

const ENGINE_ACTIONS: Record<EngineId, string> = {
  chatgpt:
    "Publish a short service-area page and earn third-party mentions a general model can repeat: directories, the Google Business profile, and one local page that states the city and category in the first paragraph.",
  google_aio:
    "Use the prompt phrasing in the title and H1, add FAQPage and LocalBusiness schema, and complete the Google Business profile so AI Overviews have a clear entity to cite.",
  perplexity:
    "Perplexity cites live pages. Publish an FAQ with specific answers and earn one or two local pages that mention the business, the city, and the category together.",
  gemini:
    "Align the Google Business categories with the prompts, and put the same FAQ on the website Gemini can retrieve.",
  grok:
    "Make the entity unambiguous: the same name, city, and category on the website and on the public profiles an assistant can read.",
};

export function buildFixPlan(options: {
  businessName: string;
  city: string;
  category: string;
  mentionRate: number;
  engines: EngineSummary[];
  leader: string | null;
  missedQueries: string[];
  website: WebsiteAudit | null;
  listings: ListingProfile[];
}): Fix[] {
  const { businessName, city, category, engines, website, listings } = options;
  const fixes: Fix[] = [];
  const missing = ENGINE_ORDER.filter(
    (engine) => engines.find((summary) => summary.engine === engine)?.status === "absent",
  );
  const competitorEngines = engines
    .filter((summary) => summary.competitors.length > 0)
    .map((summary) => summary.engine);

  if (options.leader && options.mentionRate < 0.75 && competitorEngines.length > 0) {
    fixes.push({
      id: "citation-gap",
      title: `Publish a page assistants can cite instead of ${options.leader}`,
      impact: "high",
      effort: "medium",
      why: `${options.leader} is named where people ask for a ${category} in ${city}, and ${businessName} is missing from most of those answers. Assistants repeat businesses that already appear in clear, comparable pages.`,
      action: `Create one page aimed at the prompt "best ${category} in ${city}". Name ${businessName} in the first paragraph, state the service area, and answer the questions a customer actually asks. Link it from the homepage.`,
      engines: competitorEngines,
    });
  } else if (options.missedQueries.length > 0) {
    const sample = options.missedQueries[0];
    fixes.push({
      id: "prompt-gap",
      title: `Cover the prompt "${sample}"`,
      impact: "high",
      effort: "medium",
      why: `${businessName} is absent from ${options.missedQueries.length} unbranded prompt${options.missedQueries.length === 1 ? "" : "s"}, including "${sample}".`,
      action: `Add a section or a short page that answers that prompt directly, with the city, the category, and proof a reader can check (hours, service area, or a named offer).`,
      engines: engines.filter((summary) => summary.status !== "unchecked").map((summary) => summary.engine),
    });
  }

  const firstMissing = missing[0];
  if (firstMissing) {
    fixes.push(engineFix(firstMissing, businessName, engines));
  }

  const failed = (id: WebsiteAudit["checks"][number]["id"]) =>
    website?.checks.find((check) => check.id === id)?.passed === false;

  if (website && failed("faq")) {
    fixes.push({
      id: "faq",
      title: "Add an FAQ that answers local buying questions",
      impact: "high",
      effort: "low",
      why: "The site does not show a clear FAQ. Assistants quote pages that answer a specific question in plain text.",
      action: `Add five to eight questions a customer asks before hiring a ${category} in ${city}, each with a direct answer. Mark them up with FAQPage schema.`,
      engines: ["perplexity", "google_aio", "gemini"],
    });
  }

  if (website && failed("schema_local")) {
    fixes.push({
      id: "schema-local",
      title: "Add LocalBusiness structured data",
      impact: "high",
      effort: "low",
      why: "The homepage HTML has no LocalBusiness (or a more specific subtype) in JSON-LD, so the name, address, and category are harder for machines to trust.",
      action: `Add JSON-LD for the real business type with the same name, address, phone, city, and URL used on the Google Business profile.`,
      engines: ["google_aio", "gemini"],
    });
  }

  if (website && failed("nap")) {
    fixes.push({
      id: "nap",
      title: "Make the name, address, and phone identical everywhere",
      impact: "high",
      effort: "low",
      why: website.checks.find((check) => check.id === "nap")?.detail ?? "NAP details do not agree.",
      action: "Pick one legal name, one phone number, and one address. Update the website, Google Business profile, and Yelp so all three match character for character.",
      engines: ["google_aio", "gemini", "chatgpt"],
    });
  }

  for (const engine of missing.slice(1)) {
    fixes.push(engineFix(engine, businessName, engines));
  }

  if (website && failed("schema_faq")) {
    fixes.push({
      id: "schema-faq",
      title: "Mark the FAQ up with FAQPage schema",
      impact: "medium",
      effort: "low",
      why: "FAQ copy without FAQPage JSON-LD is easier for a human to skim than for an answer engine to lift.",
      action: "Add FAQPage structured data that repeats the visible questions and answers. Do not mark up questions the page does not show.",
      engines: ["google_aio", "gemini"],
    });
  }

  if (website && failed("booking")) {
    fixes.push({
      id: "booking",
      title: "Put a contact or booking path on the homepage",
      impact: "medium",
      effort: "low",
      why: "A recommendation that does not show how to book is a dead end, and some engines look for that path when they describe a business.",
      action: "Add a visible phone link and one booking or contact action above the fold on the homepage.",
      engines: [],
    });
  }

  if (website && website.performanceScore != null && website.performanceScore < 70) {
    fixes.push({
      id: "pagespeed",
      title: "Bring the mobile PageSpeed score above 70",
      impact: "medium",
      effort: "medium",
      why: `The mobile performance score is ${website.performanceScore}. Slow pages are less likely to be fetched and quoted.`,
      action: "Compress the hero image, remove unused scripts, and retest the homepage with PageSpeed Insights on mobile.",
      engines: [],
    });
  }

  const google = listings.find((listing) => listing.platform === "google");
  const yelp = listings.find((listing) => listing.platform === "yelp");

  if (google && !google.found) {
    fixes.push({
      id: "google-listing",
      title: "Claim and complete the Google Business profile",
      impact: "high",
      effort: "medium",
      why: "No public Google Business profile was found for this name and city. Gemini and AI Overviews lean on that profile.",
      action: "Claim the profile, set the primary category, and use the same name, phone, and address as the website.",
      engines: ["gemini", "google_aio"],
    });
  }

  if (yelp && !yelp.found) {
    fixes.push({
      id: "yelp-listing",
      title: "Publish a Yelp profile with the same business name",
      impact: "medium",
      effort: "medium",
      why: "Yelp is one of the few directories answer engines still cite for local proof. No profile was found.",
      action: "Create the profile, match the NAP, and add the category and city in the business description.",
      engines: ["perplexity", "chatgpt"],
    });
  }

  if (google?.found && (google.reviewCount ?? 0) < 30) {
    fixes.push({
      id: "reviews",
      title: "Grow the public review count",
      impact: "medium",
      effort: "medium",
      why: `${google.name ?? businessName} shows ${google.reviewCount ?? 0} Google reviews in this lookup. Assistants prefer businesses a page can point at for recent proof.`,
      action: "Ask recent customers for a Google review, and reply to the ones already posted. Keep the request specific to the job that was done.",
      engines: ["perplexity", "google_aio"],
    });
  }

  return fixes;
}

function engineFix(engine: EngineId, businessName: string, engines: EngineSummary[]): Fix {
  const summary = engines.find((item) => item.engine === engine);
  const named = summary?.competitors.slice(0, 3).join(", ");
  return {
    id: `engine-${engine}`,
    title: `Get ${ENGINE_LABELS[engine]} to name ${businessName}`,
    impact: "high",
    effort: "medium",
    why: named
      ? `${ENGINE_LABELS[engine]} did not mention ${businessName} on the unbranded prompts. It named ${named}.`
      : `${ENGINE_LABELS[engine]} did not mention ${businessName} on the unbranded prompts.`,
    action: ENGINE_ACTIONS[engine],
    engines: [engine],
  };
}

export function missedUnbrandedQueries(
  queries: { id: string; text: string; branded: boolean }[],
  mentions: { queryId: string; branded: boolean; mentioned: boolean }[],
): string[] {
  return queries
    .filter((query) => !query.branded)
    .filter((query) => {
      const rows = mentions.filter((mention) => mention.queryId === query.id && !mention.branded);
      return rows.length > 0 && rows.every((mention) => !mention.mentioned);
    })
    .map((query) => query.text);
}
