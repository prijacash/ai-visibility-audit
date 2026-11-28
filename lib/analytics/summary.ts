import type { AnalyticsEvent, AnalyticsRow, AnalyticsSummary } from "@/lib/types";

function keyOf(event: AnalyticsEvent): string {
  return [
    event.category?.trim().toLowerCase() || "(none)",
    event.variant ?? "(none)",
    event.utmSource?.trim() || "(direct)",
  ].join("|");
}

/**
 * Conversion counts by niche, price variant, and utm_source.
 * Cost per sale needs ad spend, which this log does not import.
 * TODO: join a spend feed (source, niche, day, cost) and divide by purchases.
 */
export function summarizeEvents(events: AnalyticsEvent[]): AnalyticsSummary {
  const totals = {
    variantAssigned: 0,
    freeAudits: 0,
    checkouts: 0,
    purchases: 0,
    spyPurchases: 0,
  };
  const buckets = new Map<string, AnalyticsRow>();

  for (const event of events) {
    if (event.name === "variant_assigned") totals.variantAssigned += 1;
    if (event.name === "free_audit_completed") totals.freeAudits += 1;
    if (event.name === "checkout_started") totals.checkouts += 1;
    if (event.name === "purchase_completed") totals.purchases += 1;
    if (event.name === "spy_purchased") totals.spyPurchases += 1;

    if (event.name !== "free_audit_completed" && event.name !== "purchase_completed" && event.name !== "spy_purchased") continue;
    const key = keyOf(event);
    const [category, variant, utmSource] = key.split("|");
    const row = buckets.get(key) ?? {
      category,
      variant,
      utmSource,
      freeAudits: 0,
      purchases: 0,
      spyPurchases: 0,
      conversionRate: null,
    };
    if (event.name === "free_audit_completed") row.freeAudits += 1;
    if (event.name === "purchase_completed") row.purchases += 1;
    if (event.name === "spy_purchased") row.spyPurchases += 1;
    buckets.set(key, row);
  }

  const rows = [...buckets.values()]
    .map((row) => ({
      ...row,
      conversionRate: row.freeAudits === 0 ? null : row.purchases / row.freeAudits,
    }))
    .sort(
      (left, right) =>
        right.purchases - left.purchases ||
        right.freeAudits - left.freeAudits ||
        left.category.localeCompare(right.category),
    );

  return { totals, rows };
}
