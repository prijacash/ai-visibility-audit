import { positionPoints } from "@/lib/score/visibility";

export const SEO_WEIGHTS = {
  google: 0.35,
  reviews: 0.25,
  website: 0.2,
  listings: 0.15,
  chatgpt: 0.05,
} as const;

export function googleRankScore(rows: { searchPosition: number | null; mapsPosition: number | null }[]): number {
  const slots = rows.flatMap((row) => [row.searchPosition, row.mapsPosition]);
  if (slots.length === 0) return 0;
  const points = slots.map((position) => (position == null ? 0 : positionPoints(position)));
  return Math.round(points.reduce((sum, value) => sum + value, 0) / points.length);
}

export function reviewGapScore(business: { rating: number; count: number }, competitors: { rating: number; count: number }[]): number {
  if (competitors.length === 0) return business.count > 0 ? 70 : 20;
  const bestRating = Math.max(...competitors.map((row) => row.rating), business.rating, 0.1);
  const bestCount = Math.max(...competitors.map((row) => row.count), 1);
  const ratingPart = (business.rating / bestRating) * 100;
  const volumePart = Math.min(1, business.count / bestCount) * 100;
  return Math.round(ratingPart * 0.4 + volumePart * 0.6);
}

export function websiteHealthScore(performance: number | null, passed: number, total: number): number {
  const checkScore = total === 0 ? 0 : (passed / total) * 100;
  if (performance == null) return Math.round(checkScore);
  return Math.round(performance * 0.6 + checkScore * 0.4);
}

export function listingScore(rows: { consistent: boolean }[]): number {
  if (rows.length === 0) return 0;
  return Math.round((rows.filter((row) => row.consistent).length / rows.length) * 100);
}

export function overallLocalScore(parts: {
  google?: number | null;
  reviews?: number | null;
  website?: number | null;
  listings?: number | null;
  chatgpt?: number | null;
}): number {
  let weight = 0;
  let total = 0;
  for (const key of Object.keys(SEO_WEIGHTS) as (keyof typeof SEO_WEIGHTS)[]) {
    const value = parts[key];
    if (typeof value !== "number") continue;
    weight += SEO_WEIGHTS[key];
    total += value * SEO_WEIGHTS[key];
  }
  if (weight === 0) return 0;
  return Math.round(total / weight);
}
