import { DEMO_PROFILES } from "@/lib/demo/catalog";
import { normalizeName } from "@/lib/text";

export type PlaceMatch = {
  placeId: string;
  name: string;
  address: string;
  rating?: number;
  reviewCount?: number;
  photo?: string;
  website?: string;
  mapsUrl?: string;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function readMapMatches(payload: unknown): PlaceMatch[] {
  const record = asRecord(payload);
  const local = record?.local_results;
  const rows = Array.isArray(local) ? local : Array.isArray(asRecord(local)?.places) ? (asRecord(local)?.places as unknown[]) : [];
  const matches: PlaceMatch[] = [];
  for (const row of rows) {
    const item = asRecord(row);
    const name = asString(item?.title) || asString(item?.name);
    if (!name) continue;
    const placeId = asString(item?.place_id) || asString(item?.data_id) || asString(item?.link) || name;
    matches.push({
      placeId,
      name,
      address: asString(item?.address),
      rating: asNumber(item?.rating),
      reviewCount: asNumber(item?.reviews) ?? asNumber(item?.reviews_count),
      photo: asString(item?.thumbnail) || asString(item?.image) || undefined,
      website: asString(item?.website) || undefined,
      mapsUrl: asString(item?.link) || asString(item?.maps_url) || undefined,
    });
    if (matches.length === 5) break;
  }
  return matches;
}

const SAMPLE_SETS: { id: string; matches: PlaceMatch[] }[] = [
  {
    id: "harbor-pine-hvac",
    matches: [
      { placeId: "demo-harbor-pine-hvac", name: "Harbor & Pine HVAC", address: "100 Demo Harbor Way, Irvine, CA", rating: 4.1, reviewCount: 37, website: "https://harborpinehvac.example", mapsUrl: "https://maps.google.com/?cid=1000000000000000001" },
      { placeId: "demo-coolbreeze", name: "CoolBreeze Air", address: "220 Example Lane, Irvine, CA", rating: 4.8, reviewCount: 412, website: "https://coolbreeze.example" },
      { placeId: "demo-irvine-comfort", name: "Irvine Comfort Co", address: "14 Sample Park, Irvine, CA", rating: 4.6, reviewCount: 220, website: "https://irvinecomfort.example" },
      { placeId: "demo-pacific-west", name: "Pacific West Heating", address: "88 Demo Road, Irvine, CA", rating: 4.5, reviewCount: 180, website: "https://pacificwest.example" },
    ],
  },
  {
    id: "mesa-bright-dental",
    matches: [
      { placeId: "demo-mesa-bright-dental", name: "Mesa Bright Dental", address: "200 Sample Cactus Rd, Scottsdale, AZ", rating: 4.8, reviewCount: 210, website: "https://mesabrightdental.example", mapsUrl: "https://maps.google.com/?cid=1000000000000000002" },
      { placeId: "demo-cactus-smile", name: "Cactus Smile Studio", address: "40 Example Way, Scottsdale, AZ", rating: 4.7, reviewCount: 260, website: "https://cactussmile.example" },
      { placeId: "demo-old-town", name: "Old Town Dental", address: "9 Sample Street, Scottsdale, AZ", rating: 4.6, reviewCount: 140, website: "https://oldtown.example" },
      { placeId: "demo-saguaro", name: "Saguaro Family Dentistry", address: "310 Demo Trail, Scottsdale, AZ", rating: 4.5, reviewCount: 90 },
    ],
  },
  {
    id: "northline-family-law",
    matches: [
      { placeId: "demo-northline-family-law", name: "Northline Family Law", address: "300 Example Congress Ave, Austin, TX", rating: 4.4, reviewCount: 28, website: "https://northlinefamilylaw.example", mapsUrl: "https://maps.google.com/?cid=1000000000000000003" },
      { placeId: "demo-barton", name: "Barton Creek Family Law", address: "12 Sample Hill, Austin, TX", rating: 4.7, reviewCount: 160, website: "https://bartoncreek.example" },
      { placeId: "demo-lonestar", name: "Lone Star Counsel", address: "70 Demo Avenue, Austin, TX", rating: 4.6, reviewCount: 95, website: "https://lonestar.example" },
      { placeId: "demo-hill-river", name: "Hill & River Attorneys", address: "5 Example Court, Austin, TX", rating: 4.3, reviewCount: 70 },
    ],
  },
];

export function demoMatches(input: { businessName: string; city: string; category: string }): PlaceMatch[] {
  const typed = normalizeName(input.businessName);
  const known = SAMPLE_SETS.find((set) => set.matches.some((match) => normalizeName(match.name) === typed));
  const byProfile = DEMO_PROFILES.find((profile) => normalizeName(profile.input.businessName) === typed);
  const set = known ?? SAMPLE_SETS.find((entry) => entry.id === byProfile?.id);
  if (set) return set.matches;

  const city = input.city.split(",")[0]?.trim() || input.city;
  const category = input.category.trim();
  return [
    { placeId: `demo-${typed.replace(/\s+/g, "-").slice(0, 40)}`, name: input.businessName.trim(), address: `100 Sample Street, ${city}`, rating: 4.4, reviewCount: 26 },
    { placeId: "demo-alt-coast", name: `Coastal ${category}`, address: `18 Example Way, ${city}`, rating: 4.7, reviewCount: 140 },
    { placeId: "demo-alt-bright", name: `Bright Path ${category}`, address: `42 Demo Lane, ${city}`, rating: 4.6, reviewCount: 88 },
    { placeId: "demo-alt-north", name: `Northstar ${category}`, address: `7 Sample Court, ${city}`, rating: 4.3, reviewCount: 41 },
  ];
}
