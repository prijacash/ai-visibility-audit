import type { AuditRecord, FreeAudit, PriceVariant } from "@/lib/types";

export function toFreeAudit(record: AuditRecord): FreeAudit {
  const issues = record.website?.checks.filter((check) => !check.passed).length ?? null;
  return {
    id: record.id,
    createdAt: record.createdAt,
    mode: record.mode,
    dataLabel: record.dataLabel,
    input: record.input,
    score: record.score,
    verdict: record.verdict,
    engines: record.engines,
    topFixes: record.fixes.slice(0, 2),
    steps: record.steps,
    locked: {
      fixCount: Math.max(0, record.fixes.length - 2),
      queryCount: record.queries.filter((query) => !query.branded).length,
      websiteIssueCount: issues,
      listingsIncluded: record.listings.length > 0,
    },
  };
}

export function dataLabelCopy(record: Pick<AuditRecord, "dataLabel" | "input">): string | null {
  if (record.dataLabel === "prepared-sample") {
    return `${record.input.businessName} is a fictional business. These answers, scores, and listings were written for the demo. They were not retrieved from ChatGPT, Perplexity, Gemini, Google AI Overviews, or Grok.`;
  }
  if (record.dataLabel === "generated-sample") {
    return "This name is not one of the three prepared samples, and no live engine was queried. The result is a fictional illustration so the demo still completes.";
  }
  return null;
}

export type AuditOffer = FreeAudit & {
  variant: PriceVariant;
  checkout: "stripe" | "simulated";
  price: string;
};

export function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}
