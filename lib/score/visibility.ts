import { average, clamp } from "@/lib/text";
import type { EngineId, ScoreBreakdown } from "@/lib/types";

export const SCORE_WEIGHTS = {
  mentionRate: 0.5,
  positionQuality: 0.3,
  engineCoverage: 0.2,
} as const;

/** Ranked #1 is 100. An unranked mention scores like a 4th-place list slot. */
export function positionPoints(position: number | null): number {
  if (position == null) return 40;
  if (position <= 1) return 100;
  if (position === 2) return 75;
  if (position === 3) return 55;
  if (position === 4) return 40;
  return 25;
}

export type ScoreInput = {
  engine: EngineId;
  mentioned: boolean;
  position: number | null;
};

/**
 * Score unbranded prompts only. Callers drop branded queries ("{name} reviews")
 * before this runs, because ranking for your own name is not local discovery.
 * Engine calls that errored are omitted. Coverage is the share of engines
 * that returned an answer and named the business at least once. An outage
 * does not count as invisibility.
 */
export function scoreVisibility(
  mentions: ScoreInput[],
  enginesAttempted: EngineId[],
): ScoreBreakdown {
  const attempted = [...new Set(enginesAttempted)];
  const hits = mentions.filter((mention) => mention.mentioned);
  const mentionRate = mentions.length === 0 ? 0 : hits.length / mentions.length;
  const positionQuality =
    hits.length === 0 ? 0 : average(hits.map((mention) => positionPoints(mention.position)));
  const enginesAnswered = new Set(mentions.map((mention) => mention.engine)).size;
  const enginesMentioned = new Set(hits.map((mention) => mention.engine)).size;
  const engineCoverage = enginesAnswered === 0 ? 0 : enginesMentioned / enginesAnswered;
  const insufficient = enginesAnswered === 0;
  const overall = insufficient
    ? 0
    : clamp(
        Math.round(
          mentionRate * 100 * SCORE_WEIGHTS.mentionRate +
            positionQuality * SCORE_WEIGHTS.positionQuality +
            engineCoverage * 100 * SCORE_WEIGHTS.engineCoverage,
        ),
        0,
        100,
      );

  return {
    overall,
    mentionRate,
    positionQuality,
    engineCoverage,
    considered: mentions.length,
    mentioned: hits.length,
    enginesAnswered,
    enginesMentioned,
    enginesAttempted: attempted.length,
    insufficient,
    weights: { ...SCORE_WEIGHTS },
  };
}
