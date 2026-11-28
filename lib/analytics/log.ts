import { randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { summarizeEvents } from "@/lib/analytics/summary";
import type { AnalyticsEvent, AnalyticsEventName, AnalyticsSummary, PriceVariant, Utm } from "@/lib/types";

const events: AnalyticsEvent[] = [];
let loaded = false;
const MAX_EVENTS = 5_000;

function directory(): string | null {
  const dir = process.env.AUDIT_DATA_DIR?.trim() || "/tmp/ai-visibility-audit";
  try {
    mkdirSync(dir, { recursive: true });
    return dir;
  } catch {
    return null;
  }
}

function ensureLoaded(): void {
  if (loaded) return;
  loaded = true;
  const dir = directory();
  if (!dir) return;
  const path = join(dir, "events.jsonl");
  if (!existsSync(path)) return;
  try {
    for (const line of readFileSync(path, "utf8").split("\n")) {
      if (!line.trim()) continue;
      events.push(JSON.parse(line) as AnalyticsEvent);
    }
  } catch {
    // A corrupt line should not take down the page.
  }
  if (events.length > MAX_EVENTS) events.splice(0, events.length - MAX_EVENTS);
}

export function recordEvent(input: {
  name: AnalyticsEventName;
  variant?: PriceVariant | null;
  category?: string | null;
  utm?: Utm;
  auditId?: string;
}): AnalyticsEvent {
  ensureLoaded();
  const event: AnalyticsEvent = {
    id: randomUUID(),
    at: new Date().toISOString(),
    name: input.name,
    variant: input.variant ?? null,
    category: input.category?.trim().toLowerCase() || null,
    utmSource: input.utm?.source?.trim() || null,
    utmMedium: input.utm?.medium?.trim() || null,
    utmCampaign: input.utm?.campaign?.trim() || null,
    auditId: input.auditId,
  };
  events.push(event);
  if (events.length > MAX_EVENTS) events.shift();
  const dir = directory();
  if (dir) {
    try {
      appendFileSync(join(dir, "events.jsonl"), `${JSON.stringify(event)}\n`);
    } catch {
      // Memory still holds the event for this process.
    }
  }
  return event;
}

export function analyticsSummary(): AnalyticsSummary {
  ensureLoaded();
  return summarizeEvents(events);
}
