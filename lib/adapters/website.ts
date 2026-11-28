import type { AppConfig } from "@/lib/config";
import { namesMatch } from "@/lib/agent/parse";
import { assertPublicHttpUrl, asRecord, fetchText, num } from "@/lib/adapters/http";
import type { WebsiteAudit } from "@/lib/types";

const PHONE = /(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}/g;

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}

function schemaTypes(html: string): string[] {
  const types = new Set<string>();
  const blocks = html.matchAll(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  for (const block of blocks) {
    try {
      collectTypes(JSON.parse(block[1] ?? ""), types);
    } catch {
      // Ignore broken JSON-LD. The rest of the page still counts.
    }
  }
  return [...types];
}

function collectTypes(value: unknown, types: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) collectTypes(item, types);
    return;
  }
  const record = asRecord(value);
  if (!record) return;
  const kind = record["@type"];
  if (typeof kind === "string") types.add(kind);
  if (Array.isArray(kind)) {
    for (const item of kind) if (typeof item === "string") types.add(item);
  }
  for (const nested of Object.values(record)) collectTypes(nested, types);
}

export function auditHtml(html: string, input: { url: string; name: string; city: string }): WebsiteAudit {
  const text = stripTags(html);
  const types = schemaTypes(html);
  const phones = [...new Set(text.match(PHONE) ?? [])].slice(0, 6);
  const nameFound = namesMatch(text, input.name) || namesMatch(html, input.name);
  const cityFound = text.toLowerCase().includes(input.city.trim().toLowerCase());
  const hasFaq =
    types.some((type) => /faqpage/i.test(type)) || /frequently asked questions|\bfaq\b/i.test(text);
  const hasContact = /href=["'][^"']*(?:tel:|mailto:|contact)/i.test(html);
  const hasBooking = /book(?:ing)? online|schedule|request (?:an )?appointment|calendly|housecall|servicetitan/i.test(
    text,
  );
  const notes: string[] = [];
  if (!hasFaq) notes.push("No FAQ heading or FAQPage schema was found.");
  if (types.length === 0) notes.push("No schema.org JSON-LD was found.");
  else notes.push(`Schema types: ${types.join(", ")}.`);
  if (phones.length === 0) notes.push("No phone number was found in the page text.");
  if (phones.length > 1) notes.push(`More than one phone number was found: ${phones.join(", ")}.`);
  if (!cityFound) notes.push(`“${input.city}” did not appear in the page text.`);
  if (!hasContact) notes.push("No contact link (tel, mailto, or a contact URL) was found.");
  if (!hasBooking) notes.push("No booking or appointment path was found.");

  return {
    url: input.url,
    source: "live",
    fetched: true,
    performance: null,
    seo: null,
    accessibility: null,
    pageSpeedNote: null,
    hasFaqContent: hasFaq,
    schemaTypes: types,
    nap: {
      nameFound,
      cityFound,
      phones,
      consistent: nameFound && cityFound && phones.length === 1,
    },
    hasContact,
    hasBooking,
    notes,
  };
}

export async function auditLiveWebsite(
  config: AppConfig,
  input: { url: string; name: string; city: string },
  includePageSpeed: boolean,
): Promise<WebsiteAudit> {
  let website: WebsiteAudit;
  try {
    const safe = await assertPublicHttpUrl(input.url);
    const html = await fetchText(safe.toString(), 8_000);
    website = auditHtml(html, input);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Website fetch failed.";
    return {
      url: input.url,
      source: "live",
      fetched: false,
      performance: null,
      seo: null,
      accessibility: null,
      pageSpeedNote: null,
      hasFaqContent: null,
      schemaTypes: [],
      nap: { nameFound: null, cityFound: null, phones: [], consistent: null },
      hasContact: null,
      hasBooking: null,
      notes: [message],
    };
  }

  if (!includePageSpeed) {
    website.pageSpeedNote = "PageSpeed runs with the full report.";
    return website;
  }

  try {
    const endpoint = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
    endpoint.searchParams.set("url", input.url);
    endpoint.searchParams.set("strategy", "mobile");
    endpoint.searchParams.append("category", "performance");
    endpoint.searchParams.append("category", "seo");
    endpoint.searchParams.append("category", "accessibility");
    if (config.pageSpeedKey) endpoint.searchParams.set("key", config.pageSpeedKey);
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(12_000) });
    if (!response.ok) throw new Error(`PageSpeed failed (${response.status}).`);
    const payload = (await response.json()) as {
      lighthouseResult?: { categories?: Record<string, { score?: unknown }> };
    };
    const categories = payload.lighthouseResult?.categories ?? {};
    const score = (name: string) => {
      const value = num(categories[name]?.score);
      return value == null ? null : Math.round(value * 100);
    };
    website.performance = score("performance");
    website.seo = score("seo");
    website.accessibility = score("accessibility");
    website.pageSpeedNote = "Mobile Lighthouse scores from the PageSpeed Insights API.";
  } catch (error) {
    website.pageSpeedNote =
      error instanceof Error ? error.message : "PageSpeed Insights did not return scores.";
  }
  return website;
}
