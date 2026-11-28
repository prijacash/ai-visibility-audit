import type { EngineAnswer, EngineSummary, Fix, Gap, ListingProfile, WebsiteAudit } from "@/lib/types";

const DIRECTORY_HOSTS = ["yelp.com", "bbb.org", "angi.com", "thumbtack.com", "yellowpages.com", "nextdoor.com"];

export function citationUrls(answers: EngineAnswer[]): string[] {
  const urls: string[] = [];
  for (const answer of answers) {
    if (answer.error) continue;
    for (const url of answer.citations) {
      if (!urls.includes(url)) urls.push(url);
    }
  }
  return urls;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function buildGeoBrief(options: {
  businessName: string;
  city: string;
  category: string;
  mentionRate: number;
  missedQueries: string[];
  engines: EngineSummary[];
  website: WebsiteAudit | null;
  listings: ListingProfile[];
  citations: string[];
}): { gaps: Gap[]; fixes: Fix[] } {
  const { businessName, city, category, website, listings, citations } = options;
  const gaps: Gap[] = [];
  const fixes: Fix[] = [];
  const failed = (id: NonNullable<WebsiteAudit>["checks"][number]["id"]) =>
    website?.checks.find((check) => check.id === id)?.passed === false;
  const google = listings.find((listing) => listing.platform === "google");
  const yelp = listings.find((listing) => listing.platform === "yelp");
  const citedDirectories = citations.filter((url) =>
    DIRECTORY_HOSTS.some((host) => hostOf(url).endsWith(host)),
  );
  const chatgpt = options.engines.find((engine) => engine.engine === "chatgpt");

  if (options.missedQueries.length > 0 && options.mentionRate < 0.6) {
    const sample = options.missedQueries[0];
    gaps.push({
      id: "thin-pages",
      title: "Service pages do not answer what customers ask ChatGPT",
      detail: `${businessName} is missing from "${sample}". ChatGPT repeats businesses that already have a page naming the service, the city, and the company in the first paragraph.`,
    });
    fixes.push({
      id: "service-city",
      title: `Build a ${category} page for ${city}`,
      impact: "high",
      effort: "medium",
      why: `ChatGPT did not use ${businessName} for "${sample}". A thin or generic homepage gives it nothing specific to quote.`,
      action: `Publish one page aimed at that prompt. Name ${businessName} in the first paragraph, state the neighborhoods you serve, and describe the job in plain language. Link it from the homepage.`,
      engines: ["chatgpt"],
    });
  }

  if (website && failed("schema_local")) {
    gaps.push({
      id: "schema",
      title: "Structured data is missing",
      detail: website.checks.find((check) => check.id === "schema_local")?.detail ?? "No LocalBusiness schema was found.",
    });
    fixes.push({
      id: "schema-local",
      title: "Add LocalBusiness and Service schema",
      impact: "high",
      effort: "low",
      why: "ChatGPT and other retrievers trust a machine-readable name, address, phone, city, and service type.",
      action: `Add JSON-LD for LocalBusiness (or the closest subtype) and Service. Use the same name, phone, and city as the Google Business profile.`,
      engines: ["chatgpt"],
    });
  }

  if (website && failed("faq")) {
    gaps.push({
      id: "faq",
      title: "No FAQ answering customer questions",
      detail: "The site does not answer the questions people type before they hire, so ChatGPT has no short passage to lift.",
    });
    fixes.push({
      id: "faq",
      title: "Add an FAQ in the customer's words",
      impact: "high",
      effort: "low",
      why: `People ask ChatGPT things like "who should I call for ${category} near ${city}". A visible FAQ is the passage it can quote.`,
      action: `Write five to eight questions a customer asks before hiring a ${category} in ${city}, each with a direct answer. Mark them up with FAQPage schema.`,
      engines: ["chatgpt"],
    });
  } else if (website && failed("schema_faq")) {
    gaps.push({
      id: "schema-faq",
      title: "The FAQ is not marked up",
      detail: "FAQ copy is on the page, but FAQPage JSON-LD was not found.",
    });
    fixes.push({
      id: "schema-faq",
      title: "Mark the FAQ up with FAQPage schema",
      impact: "medium",
      effort: "low",
      why: "Visible answers are easier for a person to skim than for ChatGPT to lift when they are not in structured data.",
      action: "Add FAQPage JSON-LD that repeats the questions and answers already on the page.",
      engines: ["chatgpt"],
    });
  }

  if (website && failed("nap")) {
    gaps.push({
      id: "nap",
      title: "Name, address, and phone do not match",
      detail: website.checks.find((check) => check.id === "nap")?.detail ?? "NAP details disagree.",
    });
    fixes.push({
      id: "nap",
      title: "Make the name, address, and phone identical everywhere",
      impact: "high",
      effort: "low",
      why: "ChatGPT drops or merges businesses when the website, Google profile, and directories disagree.",
      action: "Pick one legal name, one phone number, and one address. Update the website, Google Business profile, and Yelp so they match.",
      engines: ["chatgpt"],
    });
  }

  const thinYelp = Boolean(yelp?.found && (yelp.reviewCount ?? 0) < 20);
  const missingYelp = Boolean(yelp && !yelp.found);
  const weakDirectory = missingYelp || thinYelp || (citedDirectories.length > 0 && Boolean(website && failed("nap")));
  if (weakDirectory) {
    const hosts = citedDirectories.map(hostOf).filter(Boolean);
    gaps.push({
      id: "directories",
      title: "Weak or missing on sources ChatGPT cites",
      detail: hosts.length
        ? `This answer cites ${hosts.join(", ")}. ${missingYelp ? "No Yelp profile was found." : thinYelp ? "The Yelp profile is thin." : "Those profiles need the same name, phone, and city as the website."}`
        : missingYelp
          ? "No Yelp profile was found. ChatGPT often cites Yelp, BBB, and local directories for this kind of prompt."
          : "The Yelp profile has little for ChatGPT to quote, and the name or phone may not match the website.",
    });
    fixes.push({
      id: "directories",
      title: "Get listed, and consistent, on the directories ChatGPT cites",
      impact: "high",
      effort: "medium",
      why: "ChatGPT prefers businesses it can confirm on a second site, not only on their own domain.",
      action: `Claim Yelp and any directory named in the citations. Use the same name, phone, city, and category. BBB and local association lists count.`,
      engines: ["chatgpt"],
    });
  }

  const reviewCount = google?.found ? (google.reviewCount ?? 0) : 0;
  if ((google && !google.found) || (google?.found && reviewCount < 40)) {
    gaps.push({
      id: "reviews",
      title: "Few reviews that mention the service and the city",
      detail: google?.found
        ? `${google.name ?? businessName} shows ${reviewCount} Google reviews in this lookup. Short, generic reviews do not give ChatGPT a sentence it can repeat.`
        : "No public Google review count was found.",
    });
    fixes.push({
      id: "reviews",
      title: "Earn reviews that name the service and the city",
      impact: "medium",
      effort: "medium",
      why: "A review that says what you did and where you did it is closer to the prompt than a star rating alone.",
      action: `Ask recent customers to mention ${category} and ${city} in a Google review. Reply to the reviews that are already there.`,
      engines: ["chatgpt"],
    });
  }

  if (options.mentionRate < 0.5 && chatgpt && chatgpt.status !== "unchecked") {
    fixes.push({
      id: "local-mentions",
      title: "Get mentioned in a local article or list",
      impact: "medium",
      effort: "high",
      why: `${businessName} is absent from most unbranded ChatGPT prompts. Roundups and local stories are the pages those answers cite.`,
      action: `Pitch one local article, neighborhood list, or association page that names ${businessName}, ${category}, and ${city} in the same paragraph.`,
      engines: ["chatgpt"],
    });
  }

  return { gaps, fixes };
}
