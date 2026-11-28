import type { AppConfig } from "@/lib/config";
import { namesMatch } from "@/lib/agent/parse";
import { asArray, asRecord, num, str } from "@/lib/adapters/http";
import type { ProfileSnapshot } from "@/lib/types";

/**
 * Directory lookups are pluggable. SerpApi and Outscraper are both optional.
 * Response fields vary by vendor and product, so parsing is defensive and a
 * failed call becomes an error snapshot instead of a guessed profile.
 */

function notConfigured(kind: "Google Business" | "Yelp"): ProfileSnapshot {
  return {
    provider: "none",
    status: "not_configured",
    notes: [`No directory provider key is set, so ${kind} was not checked.`],
  };
}

function failed(provider: string, message: string): ProfileSnapshot {
  return { provider, status: "error", notes: [message] };
}

async function getJson(url: string, headers?: Record<string, string>): Promise<unknown> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(12_000),
    headers: { accept: "application/json", ...headers },
  });
  if (!response.ok) throw new Error(`Directory request failed (${response.status}).`);
  return response.json();
}

function profileFromFields(
  provider: string,
  fields: {
    name?: string;
    rating?: number;
    reviews?: number;
    categories?: string[];
    address?: string;
    phone?: string;
    url?: string;
  },
  businessName: string,
): ProfileSnapshot {
  if (!fields.name) {
    return { provider, status: "missing", notes: ["The provider returned no matching listing."] };
  }
  const matched = namesMatch(fields.name, businessName) || namesMatch(businessName, fields.name);
  if (!matched) {
    return {
      provider,
      status: "missing",
      name: fields.name,
      notes: [`The closest listing was “${fields.name}”, which does not match ${businessName}.`],
    };
  }
  return {
    provider,
    status: "found",
    name: fields.name,
    rating: fields.rating,
    reviewCount: fields.reviews,
    categories: fields.categories,
    address: fields.address,
    phone: fields.phone,
    url: fields.url,
    notes: [`Matched a ${provider} listing named “${fields.name}”.`],
  };
}

function firstPlace(payload: unknown): Record<string, unknown> | null {
  const record = asRecord(payload);
  if (!record) return null;
  const place = asRecord(record.place_results) ?? asRecord(record.data);
  if (place && (str(place.title) || str(place.name))) return place;
  const local = asArray(record.local_results)[0] ?? asArray(record.organic_results)[0];
  return asRecord(local);
}

function categoriesOf(value: unknown): string[] | undefined {
  if (typeof value === "string" && value.trim()) return [value.trim()];
  if (!Array.isArray(value)) return undefined;
  const names = value
    .map((item) => (typeof item === "string" ? item : str(asRecord(item)?.title) ?? str(asRecord(item)?.name)))
    .filter((item): item is string => Boolean(item));
  return names.length ? names : undefined;
}

export async function lookupGoogle(config: AppConfig, input: { name: string; city: string }): Promise<ProfileSnapshot> {
  if (config.directoryProvider === "none") return notConfigured("Google Business");
  const query = `${input.name} ${input.city}`;
  try {
    if (config.directoryProvider === "serpapi" && config.serpApiKey) {
      const url = new URL("https://serpapi.com/search.json");
      url.searchParams.set("engine", "google_maps");
      url.searchParams.set("q", query);
      url.searchParams.set("api_key", config.serpApiKey);
      const payload = await getJson(url.toString());
      const place = firstPlace(payload);
      return profileFromFields(
        "serpapi",
        {
          name: str(place?.title) ?? str(place?.name),
          rating: num(place?.rating),
          reviews: num(place?.reviews) ?? num(place?.reviews_count),
          categories: categoriesOf(place?.type) ?? categoriesOf(place?.types),
          address: str(place?.address),
          phone: str(place?.phone),
          url: str(place?.website) ?? str(place?.link),
        },
        input.name,
      );
    }
    const url = new URL("https://api.app.outscraper.com/maps/search-v3");
    url.searchParams.set("query", query);
    url.searchParams.set("limit", "5");
    const payload = await getJson(url.toString(), { "X-API-KEY": config.outscraperKey ?? "" });
    const record = asRecord(payload);
    if (str(record?.status)?.toLowerCase() === "pending") {
      return failed("outscraper", "Outscraper returned an async job. This adapter expects a synchronous JSON result.");
    }
    const row =
      asRecord(asArray(payload)[0]) ??
      asRecord(asArray(record?.data)[0]) ??
      asRecord(asArray(asArray(record?.data)[0])[0]);
    return profileFromFields(
      "outscraper",
      {
        name: str(row?.name) ?? str(row?.title),
        rating: num(row?.rating),
        reviews: num(row?.reviews) ?? num(row?.reviews_count),
        categories: categoriesOf(row?.category) ?? categoriesOf(row?.categories),
        address: str(row?.full_address) ?? str(row?.address),
        phone: str(row?.phone),
        url: str(row?.site) ?? str(row?.website),
      },
      input.name,
    );
  } catch (error) {
    return failed(config.directoryProvider, error instanceof Error ? error.message : "Google lookup failed.");
  }
}

export async function lookupYelp(
  config: AppConfig,
  input: { name: string; city: string; category: string },
): Promise<ProfileSnapshot> {
  if (config.directoryProvider === "none") return notConfigured("Yelp");
  try {
    if (config.directoryProvider === "serpapi" && config.serpApiKey) {
      const url = new URL("https://serpapi.com/search.json");
      url.searchParams.set("engine", "yelp");
      url.searchParams.set("find_desc", `${input.name} ${input.category}`);
      url.searchParams.set("find_loc", input.city);
      url.searchParams.set("api_key", config.serpApiKey);
      const payload = await getJson(url.toString());
      const record = asRecord(payload);
      const rows = asArray(record?.organic_results);
      const match =
        rows
          .map((row) => asRecord(row))
          .find((row) => row && namesMatch(str(row.title) ?? "", input.name)) ?? asRecord(rows[0]);
      return profileFromFields(
        "serpapi",
        {
          name: str(match?.title),
          rating: num(match?.rating),
          reviews: num(match?.reviews),
          categories: categoriesOf(match?.categories),
          url: str(match?.link),
        },
        input.name,
      );
    }
    const url = new URL("https://api.app.outscraper.com/yelp-search");
    url.searchParams.set("query", `${input.name} ${input.category} ${input.city}`);
    url.searchParams.set("limit", "5");
    const payload = await getJson(url.toString(), { "X-API-KEY": config.outscraperKey ?? "" });
    const record = asRecord(payload);
    const row = asRecord(asArray(record?.data)[0]) ?? asRecord(asArray(payload)[0]);
    return profileFromFields(
      "outscraper",
      {
        name: str(row?.name) ?? str(row?.title),
        rating: num(row?.rating),
        reviews: num(row?.reviews) ?? num(row?.reviews_count),
        categories: categoriesOf(row?.categories),
        url: str(row?.url) ?? str(row?.link),
        phone: str(row?.phone),
      },
      input.name,
    );
  } catch (error) {
    return failed(config.directoryProvider, error instanceof Error ? error.message : "Yelp lookup failed.");
  }
}

export async function lookupAiOverview(config: AppConfig, query: string): Promise<{ text: string; note?: string } | null> {
  if (config.directoryProvider === "none") return null;
  try {
    if (config.directoryProvider === "serpapi" && config.serpApiKey) {
      const url = new URL("https://serpapi.com/search.json");
      url.searchParams.set("engine", "google");
      url.searchParams.set("q", query);
      url.searchParams.set("api_key", config.serpApiKey);
      const payload = await getJson(url.toString());
      const overview = asRecord(asRecord(payload)?.ai_overview);
      if (!overview) return { text: "", note: "No AI Overview was returned for this query." };
      const blocks = asArray(overview.text_blocks);
      const lines: string[] = [];
      for (const block of blocks) {
        const record = asRecord(block);
        const snippet = str(record?.snippet);
        if (snippet) lines.push(snippet);
        asArray(record?.list).forEach((item, index) => {
          const text = str(asRecord(item)?.snippet) ?? str(asRecord(item)?.title);
          if (text) lines.push(`${index + 1}. ${text}`);
        });
      }
      const paragraph = str(overview.snippet);
      if (paragraph) lines.unshift(paragraph);
      return lines.length
        ? { text: lines.join("\n") }
        : { text: "", note: "An AI Overview object was present but had no text." };
    }
    const url = new URL("https://api.app.outscraper.com/google-search");
    url.searchParams.set("query", query);
    url.searchParams.set("limit", "1");
    const payload = await getJson(url.toString(), { "X-API-KEY": config.outscraperKey ?? "" });
    const record = asRecord(payload);
    const text =
      str(record?.ai_overview) ??
      str(asRecord(record?.ai_overview)?.snippet) ??
      str(asRecord(asArray(record?.data)[0])?.ai_overview);
    return text ? { text } : { text: "", note: "No AI Overview text was found in the Outscraper response." };
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "AI Overview lookup failed.");
  }
}
