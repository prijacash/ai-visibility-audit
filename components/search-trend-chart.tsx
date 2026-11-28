import type { SearchTrend } from "@/lib/content/search-trend";

/**
 * Horizontal share chart. Renders nothing until `trend` has points and a sources caption,
 * so the page never shows made-up numbers.
 */
export function SearchTrendChart({ trend }: { trend: SearchTrend | null }) {
  if (!trend || trend.points.length === 0 || !trend.sources.trim()) return null;
  const max = Math.max(...trend.points.map((point) => point.share), 1);

  return (
    <section className="mx-auto max-w-6xl px-4 pb-4" aria-labelledby="search-trend-title">
      <h2 id="search-trend-title" className="display text-3xl text-navy">
        {trend.title ?? "Where search is going"}
      </h2>
      <ul className="mt-6 grid gap-4">
        {trend.points.map((point) => (
          <li key={point.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-navy">{point.label}</span>
              <span className="text-muted">{point.share}%</span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-sand">
              <div
                className="h-full rounded-full bg-teal"
                style={{ width: `${Math.max(0, Math.min(100, (point.share / max) * 100))}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm leading-6 text-muted">Sources: {trend.sources}</p>
    </section>
  );
}
