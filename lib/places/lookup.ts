import { engineKeys, getMode } from "@/lib/config";
import { fetchJson } from "@/lib/http";
import { demoMatches, readMapMatches, type PlaceMatch } from "@/lib/places/match";

export type PlaceLookup = {
  matches: PlaceMatch[];
  source: "demo" | "live";
};

export async function lookupPlaces(input: { businessName: string; city: string; category: string }): Promise<PlaceLookup> {
  const key = engineKeys().serpapi;
  if (getMode() === "demo" || !key) return { matches: demoMatches(input), source: "demo" };
  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_maps");
  url.searchParams.set("q", `${input.businessName} ${input.category} ${input.city}`);
  url.searchParams.set("api_key", key);
  const matches = readMapMatches(await fetchJson(url.toString(), { method: "GET" }));
  return { matches: matches.slice(0, 5), source: "live" };
}
