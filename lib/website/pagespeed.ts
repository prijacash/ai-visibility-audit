export type PageSpeedScores = {
  performance: number | null;
  seo: number | null;
};

export function readPageSpeedScores(payload: unknown): PageSpeedScores {
  if (!payload || typeof payload !== "object") {
    return { performance: null, seo: null };
  }
  const categories = (payload as { lighthouseResult?: { categories?: unknown } }).lighthouseResult
    ?.categories;
  if (!categories || typeof categories !== "object") {
    return { performance: null, seo: null };
  }
  const record = categories as Record<string, { score?: unknown }>;
  return {
    performance: asPercent(record.performance?.score),
    seo: asPercent(record.seo?.score),
  };
}

function asPercent(score: unknown): number | null {
  if (typeof score !== "number" || Number.isNaN(score)) return null;
  return Math.round(Math.min(1, Math.max(0, score)) * 100);
}

export function pageSpeedEndpoint(url: string, apiKey?: string): string {
  const endpoint = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  endpoint.searchParams.set("url", url);
  endpoint.searchParams.set("strategy", "mobile");
  endpoint.searchParams.append("category", "performance");
  endpoint.searchParams.append("category", "seo");
  if (apiKey) endpoint.searchParams.set("key", apiKey);
  return endpoint.toString();
}
