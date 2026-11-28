import type { AnalyticsEvent, PriceVariant } from "@/lib/types";

export type Bucket = {
  key: string;
  label: string;
  freeAudits: number;
  checkouts: number;
  paid: number;
  revenueCents: number;
  conversion: number | null;
};

export type AnalyticsSummary = {
  pageViews: number;
  variantAssignments: number;
  freeAudits: number;
  checkouts: number;
  paid: number;
  revenueCents: number;
  conversion: number | null;
  byVariant: Bucket[];
  byCategory: Bucket[];
  bySource: Bucket[];
};

function rate(paid: number, free: number): number | null {
  if (free === 0) return null;
  return paid / free;
}

function bucketize(
  events: AnalyticsEvent[],
  keyOf: (event: AnalyticsEvent) => { key: string; label: string } | null,
): Bucket[] {
  const map = new Map<string, Bucket>();
  for (const event of events) {
    if (
      event.type !== "free_audit_completed" &&
      event.type !== "checkout_started" &&
      event.type !== "paid_conversion"
    ) {
      continue;
    }
    const id = keyOf(event);
    if (!id) continue;
    const current = map.get(id.key) ?? {
      key: id.key,
      label: id.label,
      freeAudits: 0,
      checkouts: 0,
      paid: 0,
      revenueCents: 0,
      conversion: null,
    };
    if (event.type === "free_audit_completed") current.freeAudits += 1;
    if (event.type === "checkout_started") current.checkouts += 1;
    if (event.type === "paid_conversion") {
      current.paid += 1;
      current.revenueCents += event.priceCents ?? 0;
    }
    map.set(id.key, current);
  }
  return [...map.values()]
    .map((bucket) => ({ ...bucket, conversion: rate(bucket.paid, bucket.freeAudits) }))
    .sort((a, b) => b.freeAudits - a.freeAudits || a.label.localeCompare(b.label));
}

export function summarizeEvents(events: AnalyticsEvent[]): AnalyticsSummary {
  const free = events.filter((event) => event.type === "free_audit_completed").length;
  const paidEvents = events.filter((event) => event.type === "paid_conversion");
  const categories = new Map<string, string>();
  for (const event of events) {
    const raw = event.category?.trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (!categories.has(key)) categories.set(key, raw);
  }

  return {
    pageViews: events.filter((event) => event.type === "page_view").length,
    variantAssignments: events.filter((event) => event.type === "variant_assigned").length,
    freeAudits: free,
    checkouts: events.filter((event) => event.type === "checkout_started").length,
    paid: paidEvents.length,
    revenueCents: paidEvents.reduce((sum, event) => sum + (event.priceCents ?? 0), 0),
    conversion: rate(paidEvents.length, free),
    byVariant: bucketize(events, (event) =>
      event.variant ? { key: event.variant, label: variantLabel(event.variant) } : null,
    ),
    byCategory: bucketize(events, (event) => {
      const raw = event.category?.trim();
      if (!raw) return { key: "uncategorized", label: "Uncategorized" };
      const key = raw.toLowerCase();
      return { key, label: categories.get(key) ?? raw };
    }),
    bySource: bucketize(events, (event) => {
      const source = event.utmSource?.trim();
      if (!source) return { key: "(direct)", label: "(direct)" };
      return { key: source.toLowerCase(), label: source };
    }),
  };
}

function variantLabel(variant: PriceVariant): string {
  return variant === "a" ? "A" : "B";
}
