export type SerpPlace = {
  name: string;
  position: number;
  rating?: number;
  reviews?: number;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function placesFrom(value: unknown): SerpPlace[] {
  const rows = Array.isArray(value) ? value : asRecord(value)?.places;
  if (!Array.isArray(rows)) return [];
  const places: SerpPlace[] = [];
  rows.forEach((row, index) => {
    const record = asRecord(row);
    const name = typeof record?.title === "string" ? record.title : typeof record?.name === "string" ? record.name : "";
    if (!name) return;
    places.push({
      name,
      position: asNumber(record?.position) ?? index + 1,
      rating: asNumber(record?.rating),
      reviews: asNumber(record?.reviews) ?? asNumber(record?.reviews_count),
    });
  });
  return places;
}

export function readSerpPlaces(payload: unknown): SerpPlace[] {
  const record = asRecord(payload);
  return placesFrom(record?.local_results ?? record?.organic_results);
}

export function placePosition(places: SerpPlace[], businessName: string): number | null {
  const needle = businessName.toLowerCase();
  const hit = places.find((place) => place.name.toLowerCase().includes(needle) || needle.includes(place.name.toLowerCase()));
  return hit?.position ?? null;
}
