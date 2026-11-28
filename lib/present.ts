import type { AuditRecord, FreeAudit, PriceVariant } from "@/lib/types";

export function toFreeAudit(record: AuditRecord): FreeAudit {
  const issues = record.website?.checks.filter((check) => !check.passed).length ?? null;
  const rank = record.local.ranks[0];
  const problemTitles = record.gaps.map((gap) => gap.title);
  for (const fix of record.fixes) {
    if (problemTitles.length >= 3) break;
    if (!problemTitles.includes(fix.title)) problemTitles.push(fix.title);
  }
  return {
    id: record.id,
    createdAt: record.createdAt,
    mode: record.mode,
    dataLabel: record.dataLabel,
    input: record.input,
    verdict: record.verdict,
    steps: record.steps,
    failure: record.failure,
    localScore: record.local.sections.overall,
    mainRank: rank
      ? {
          query: rank.query,
          searchPosition: rank.searchPosition,
          mapsPosition: rank.mapsPosition,
          leaders: rank.leaders.slice(0, 3),
        }
      : null,
    problemTitles: problemTitles.slice(0, 3),
    locked: {
      fixCount: record.fixes.length,
      queryCount: record.queries.filter((query) => !query.branded).length,
      websiteIssueCount: issues,
      listingsIncluded: record.listings.length > 0,
    },
  };
}

export function dataLabelCopy(record: Pick<AuditRecord, "dataLabel" | "input">): string | null {
  if (record.dataLabel === "prepared-sample") {
    return `${record.input.businessName} is an example business. These Google, review, website, and ChatGPT results were written for the demo. They were not retrieved live.`;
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
