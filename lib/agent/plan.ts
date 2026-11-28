import type {
  CompetitorTally,
  EngineSummary,
  Fix,
  ProfileSnapshot,
  ScoreBreakdown,
  WebsiteAudit,
} from "@/lib/types";

export type PlanContext = {
  businessName: string;
  city: string;
  category: string;
  score: ScoreBreakdown;
  engines: EngineSummary[];
  competitors: CompetitorTally[];
  website: WebsiteAudit;
  google: ProfileSnapshot;
  yelp: ProfileSnapshot;
  queries: string[];
};

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

export function planFixes(context: PlanContext): Fix[] {
  const fixes: Fix[] = [];
  const { businessName, city, category, website, google, yelp, queries } = context;
  const leadQuery = queries[0] ?? `${category} in ${city}`;
  const missed = context.engines.filter((engine) => engine.status === "not_mentioned");
  const partial = context.engines.filter(
    (engine) => engine.status === "mentioned" && engine.mentionCount < engine.queryCount,
  );
  const leader = context.competitors[0];

  if (missed.length > 0 || context.score.mentionRate < 0.5) {
    const who = missed.length
      ? missed.map((engine) => engine.label).join(", ")
      : "these assistants";
    fixes.push({
      id: "answer-pages",
      priority: "high",
      title: "Publish a page that answers the question directly",
      why: `${who} did not name ${businessName} for most of the ${category} questions in ${city}. Assistants repeat businesses that already publish a clear answer.`,
      action: `Add a page aimed at “${leadQuery}”. Put the service, the city, the service area, and a way to call in the first screen. Use the same words a customer would type.`,
    });
  } else if (partial.length > 0) {
    fixes.push({
      id: "close-gaps",
      priority: "medium",
      title: `Cover the questions ${partial.map((engine) => engine.label).join(", ")} still skip`,
      why: `${businessName} is named often, but not on every question. The misses are where a competitor can still take the click.`,
      action: `For each missed question, add a short section that answers it in plain language and names ${city}. Start with “${leadQuery}”.`,
    });
  }

  if (website.nap.consistent === false) {
    const phones = website.nap.phones.length
      ? ` Phones found: ${website.nap.phones.join(", ")}.`
      : " A phone number was not found on the page.";
    fixes.push({
      id: "nap",
      priority: "high",
      title: "Make the name, address, and phone identical everywhere",
      why: `The site does not show one consistent name, city, and phone.${phones} Conflicting details are easy for an assistant to drop.`,
      action: `Pick one public name, one address in ${city}, and one phone. Use them on the website, Google Business, and Yelp.`,
    });
  }

  if (website.hasFaqContent === false) {
    fixes.push({
      id: "faq",
      priority: "high",
      title: "Add an FAQ that uses the customer’s wording",
      why: "The site has no FAQ content. Assistants look for a question and a direct answer they can quote.",
      action: `Add three to six questions, including “${leadQuery}”, each with a two or three sentence answer. Mark them up as FAQPage schema.`,
    });
  }

  if (website.fetched && website.schemaTypes.length === 0) {
    fixes.push({
      id: "schema",
      priority: "high",
      title: "Add LocalBusiness structured data",
      why: "No schema.org type was found. A LocalBusiness block gives assistants one machine-readable description of the business.",
      action:
        "Add JSON-LD for LocalBusiness (or the more specific type) with the same name, address, phone, and URL used everywhere else.",
    });
  }

  if (website.hasContact === false || website.hasBooking === false) {
    fixes.push({
      id: "contact-booking",
      priority: "medium",
      title: "Put a call or booking path on the page assistants will quote",
      why: "A recommendation that does not show how to hire you is easy to skip.",
      action:
        "Add a phone link and either a booking form or a clear “request service” path on the service page, not only in the footer.",
    });
  }

  if (google.status === "missing") {
    fixes.push({
      id: "google-profile",
      priority: "high",
      title: "Claim and complete the Google Business Profile",
      why: `No public Google Business match was found for ${businessName} in ${city}. That profile is one of the sources assistants and Google AI Overviews cite.`,
      action:
        "Claim the profile, set the primary category, add the same phone and website, and upload recent photos of real jobs.",
    });
  } else if (google.status === "found" && (google.reviewCount ?? 0) < 15) {
    fixes.push({
      id: "google-reviews",
      priority: "medium",
      title: "Ask recent customers for a Google review",
      why: `${google.reviewCount ?? 0} Google reviews is thin next to competitors that assistants already name.`,
      action:
        "After a completed job, ask the customer to review the Google profile. Do not offer a reward for a positive review.",
    });
  }

  if (yelp.status === "missing") {
    fixes.push({
      id: "yelp-profile",
      priority: "medium",
      title: "Complete the Yelp listing",
      why: "Yelp is still quoted in local answers. A missing or empty listing is a gap next to competitors who have one.",
      action: "Claim the listing, match the name and phone, and fill in the services and service area.",
    });
  }

  if (leader && leader.mentions > context.score.mentions) {
    fixes.push({
      id: "citations",
      priority: "medium",
      title: `Earn mentions on pages that already name ${leader.name}`,
      why: `${leader.name} was named in ${leader.mentions} answers, more often than ${businessName}. Assistants reuse those third-party pages.`,
      action:
        "Find the local roundups, directories, and sponsorship pages that name that competitor. Ask for a factual inclusion with the same name and phone you use everywhere else.",
    });
  }

  if (website.performance != null && website.performance < 50) {
    fixes.push({
      id: "pagespeed",
      priority: "medium",
      title: "Speed up the mobile page",
      why: `The mobile performance score is ${website.performance}. A slow page is less likely to be fetched and quoted.`,
      action: "Compress the hero image, cut unused scripts, and make the text visible without waiting on a slider.",
    });
  }

  if (fixes.length < 2) {
    fixes.push({
      id: "keep-current",
      priority: "low",
      title: "Keep the service pages current",
      why: `${businessName} is already named often. Stale hours, prices, or an old phone number are the easiest way to lose that.`,
      action: `Review the ${category} pages for ${city} each quarter and remove anything that is no longer true.`,
    });
  }

  if (fixes.length < 2) {
    fixes.push({
      id: "recheck",
      priority: "low",
      title: "Run the same questions again after the edits",
      why: "The score only moves after the pages assistants read have changed.",
      action: "Repeat this audit after the new pages are public. Compare the engines that missed you.",
    });
  }

  const seen = new Set<string>();
  return fixes
    .filter((fix) => {
      if (seen.has(fix.id)) return false;
      seen.add(fix.id);
      return true;
    })
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority])
    .slice(0, 7);
}

export function writeNarrative(context: PlanContext): string {
  const { businessName, score, engines, competitors, website } = context;
  const scored = engines.filter((engine) => engine.queryCount > 0);
  const best = scored
    .map((engine) => engine.bestPosition)
    .filter((position): position is number => position != null)
    .sort((a, b) => a - b)[0];
  const leader = competitors[0];

  const named =
    score.answersScored === 0
      ? `${businessName} could not be scored against assistant answers, because none were available.`
      : score.mentions === 0
        ? `${businessName} was not named in any of the ${score.answersScored} answers.`
        : `${businessName} was named in ${score.mentions} of ${score.answersScored} answers, on ${score.enginesMentioned} of ${score.enginesScored} assistants.`;

  const placement = best != null ? ` The best placement was #${best}.` : "";
  const rival =
    leader && leader.mentions > score.mentions
      ? ` ${leader.name} was named more often (${leader.mentions} answers).`
      : leader
        ? ` ${leader.name} is the competitor named most often alongside the business.`
        : "";

  const siteBits: string[] = [];
  if (website.hasFaqContent === false) siteBits.push("the site has no FAQ");
  if (website.nap.consistent === false) siteBits.push("the name, address, and phone are not consistent");
  if (website.schemaTypes.length === 0 && website.fetched) siteBits.push("no schema.org type was found");
  const site = siteBits.length ? ` ${siteBits[0]!.charAt(0).toUpperCase()}${siteBits[0]!.slice(1)}${siteBits.length > 1 ? `, and ${siteBits.slice(1).join(", ")}` : ""}.` : "";

  return `${named}${placement}${rival}${site}`.replace(/\s+/g, " ").trim();
}
