import type { Fix, Gap } from "@/lib/types";
import type { LocalSeo } from "@/lib/seo/types";

export function localVerdict(local: LocalSeo, input: { businessName: string; city: string }): string {
  const leader = local.ranks.flatMap((row) => row.leaders).find((name) => name !== input.businessName);
  if (local.sections.overall >= 75) {
    return `${input.businessName} is easy to find on Google in ${input.city}.`;
  }
  if (leader && local.sections.google < 55) {
    return `Google is sending ${input.city} searches to ${leader} ahead of ${input.businessName}.`;
  }
  if (leader) {
    return `${input.businessName} shows up for some searches in ${input.city}. ${leader} is still ahead.`;
  }
  return `${input.businessName} is hard to find on Google in ${input.city}.`;
}

export function localPlan(
  local: LocalSeo,
  input: { businessName: string; city: string; category: string },
): { gaps: Gap[]; fixes: Fix[] } {
  const gaps: Gap[] = [];
  const fixes: Fix[] = [];
  const missed = local.ranks.filter((row) => row.mapsPosition == null || row.mapsPosition > 3 || (row.searchPosition != null && row.searchPosition > 3) || row.searchPosition == null);
  const leader = local.ranks.flatMap((row) => row.leaders).find((name) => name !== input.businessName);
  const bestReviews = Math.max(...local.reviews.competitors.map((row) => row.count), 0);

  if (missed.length > 0) {
    const sample = missed[0];
    gaps.push({
      id: "google-rank",
      title: "Google is not putting you in the local pack",
      detail: `${input.businessName} is missing or behind on “${sample.query}”.${leader ? ` ${leader} shows up instead.` : ""}`,
    });
    fixes.push({
      id: "map-pack",
      title: `Win the map pack for “${sample.query}”`,
      impact: "high",
      effort: "medium",
      why: "Most local customers never scroll past the map results.",
      action: `Set the Google Business category to ${input.category}, use the city in the profile description, and add photos from recent jobs in ${input.city}.`,
      engines: [],
    });
  }

  if (bestReviews > local.reviews.business.count) {
    gaps.push({
      id: "reviews",
      title: "Competitors have more reviews",
      detail: `${local.reviews.business.name} has ${local.reviews.business.count} Google reviews at ${local.reviews.business.rating} stars. The leader in this sample has ${bestReviews}.`,
    });
    fixes.push({
      id: "review-gap",
      title: "Close the review gap",
      impact: "high",
      effort: "medium",
      why: "Google and customers both lean on recent review volume.",
      action: `Ask every finished customer for a Google review that mentions ${input.category} and ${input.city}. Reply to the reviews you already have.`,
      engines: [],
    });
  }

  if (local.sections.website != null && local.sections.website < 70) {
    gaps.push({
      id: "website",
      title: "The website is slow or thin for local search",
      detail: "Mobile speed or on-page checks are behind what a local page needs: title, H1, service and city, schema, and a real domain.",
    });
    fixes.push({
      id: "website-health",
      title: "Fix the page Google is ranking",
      impact: "high",
      effort: "low",
      why: "A slow page, a missing H1, or no service-and-city phrase makes the listing easier to skip.",
      action: "Put the service and city in the title and H1, add LocalBusiness schema, and retest mobile PageSpeed.",
      engines: [],
    });
  }

  const napIssues = local.nap.filter((row) => !row.consistent);
  if (napIssues.length > 0) {
    gaps.push({
      id: "nap",
      title: "Name, address, or phone does not match",
      detail: napIssues.map((row) => `${row.field}: site “${row.website}”, Google “${row.google}”, Yelp “${row.yelp}”.`).join(" "),
    });
    fixes.push({
      id: "nap",
      title: "Make the listing details identical",
      impact: "high",
      effort: "low",
      why: "Google trusts a business less when the website, the map listing, and Yelp disagree.",
      action: "Pick one phone number and one address. Update the website, Google, and Yelp the same day.",
      engines: [],
    });
  }

  if (local.sections.chatgpt != null && local.sections.chatgpt < 50) {
    gaps.push({
      id: "chatgpt",
      title: "ChatGPT is not naming you",
      detail: "This is a bonus check. The same pages and profiles that help Google also give ChatGPT something to cite.",
    });
    fixes.push({
      id: "chatgpt",
      title: "Give ChatGPT a page it can cite",
      impact: "medium",
      effort: "medium",
      why: "ChatGPT repeats businesses that already appear on a clear local page and on a second site.",
      action: `Publish one page aimed at “best ${input.category} in ${input.city}” and keep the Google profile complete.`,
      engines: ["chatgpt"],
    });
  }

  return { gaps, fixes };
}
