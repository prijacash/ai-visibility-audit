import assert from "node:assert/strict";
import test from "node:test";
import { searchTrend } from "@/lib/content/search-trend";
import { promptsAllowed, ESTIMATED_USD_PER_PROMPT } from "@/lib/engines/budget";
import { summarizeEvents } from "@/lib/analytics/summary";
import { DEFAULT_PRICE_A_CENTS, DEFAULT_PRICE_B_CENTS, formatUsd, priceCents } from "@/lib/billing/prices";
import type { AnalyticsEvent } from "@/lib/types";

test("conversion rows group niche, price variant, and source", () => {
  const events: AnalyticsEvent[] = [
    event("free_audit_completed", "hvac", "a", "meta"),
    event("free_audit_completed", "hvac", "a", "meta"),
    event("purchase_completed", "hvac", "a", "meta"),
    event("free_audit_completed", "dentist", "b", null),
    event("variant_assigned", null, "a", "meta"),
  ];
  const summary = summarizeEvents(events);
  assert.equal(summary.totals.freeAudits, 3);
  assert.equal(summary.totals.purchases, 1);
  assert.equal(summary.totals.variantAssigned, 1);
  const hvac = summary.rows.find((row) => row.category === "hvac");
  assert.equal(hvac?.purchases, 1);
  assert.equal(hvac?.freeAudits, 2);
  assert.equal(hvac?.conversionRate, 0.5);
  assert.equal(hvac?.utmSource, "meta");
  const dentist = summary.rows.find((row) => row.category === "dentist");
  assert.equal(dentist?.utmSource, "(direct)");
  assert.equal(dentist?.variant, "b");
});

test("the search chart lists only weekly-user points that have a source link", () => {
  assert.ok(searchTrend);
  assert.deepEqual(
    searchTrend.points.map((point) => point.weeklyUsersMillions),
    [100, 200, 300, 400, 700, 800, 1200],
  );
  assert.equal(
    searchTrend.points.some((point) => [500, 900, 1000].includes(point.weeklyUsersMillions)),
    false,
  );
  for (const point of searchTrend.points) {
    assert.match(point.source.href, /^https:\/\//);
  }
  assert.equal(searchTrend.stats.length, 2);
  assert.match(searchTrend.stats[1].text, /Google still handles most searches/);
});

test("the prompt cap stays inside the cost ceiling", () => {
  delete process.env.MAX_PROMPTS_PER_AUDIT;
  delete process.env.MAX_AUDIT_COST_USD;
  assert.ok(promptsAllowed() <= Math.floor(0.15 / ESTIMATED_USD_PER_PROMPT));
  assert.ok(promptsAllowed() <= 5);
  assert.ok(ESTIMATED_USD_PER_PROMPT < 0.02);
});

test("default prices are $49 and $79", () => {
  delete process.env.PRICE_A_CENTS;
  delete process.env.PRICE_B_CENTS;
  assert.equal(priceCents("a"), DEFAULT_PRICE_A_CENTS);
  assert.equal(priceCents("b"), DEFAULT_PRICE_B_CENTS);
  assert.equal(formatUsd(4900), "$49");
  assert.equal(formatUsd(7900), "$79");
});

function event(
  name: AnalyticsEvent["name"],
  category: string | null,
  variant: AnalyticsEvent["variant"],
  source: string | null,
): AnalyticsEvent {
  return {
    id: `${name}-${category}`,
    at: "2026-01-01T00:00:00.000Z",
    name,
    variant,
    category,
    utmSource: source,
    utmMedium: null,
    utmCampaign: null,
  };
}
