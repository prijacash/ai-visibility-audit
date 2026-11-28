/**
 * Planning estimate for one ChatGPT Responses API call with web search.
 * OpenAI bills web search at about $10 per 1,000 calls ($0.01) plus model tokens.
 * gpt-4.1-mini is about $0.40 / 1M input and $1.60 / 1M output. A searched answer
 * is roughly 6,000 input tokens and 500 output tokens.
 *
 * 0.01 + 0.0024 + 0.0008 = $0.0132 per prompt.
 * Four local prompts are about $0.05. Adding the branded prompt is about $0.07.
 * This is an estimate the app uses as a cap. It is not an OpenAI invoice.
 */
export const ESTIMATED_USD_PER_PROMPT = 0.0132;

function readBounded(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export function maxPromptsPerAudit(): number {
  return Math.round(readBounded("MAX_PROMPTS_PER_AUDIT", 5, 1, 8));
}

export function maxAuditCostUsd(): number {
  return readBounded("MAX_AUDIT_COST_USD", 0.15, 0.01, 2);
}

/** Hard prompt cap and the dollar cap, whichever allows fewer calls. */
export function promptsAllowed(): number {
  const byCost = Math.max(1, Math.floor(maxAuditCostUsd() / ESTIMATED_USD_PER_PROMPT));
  return Math.min(maxPromptsPerAudit(), byCost);
}

export function estimatedAuditUsd(promptCount: number): number {
  return Math.round(promptCount * ESTIMATED_USD_PER_PROMPT * 1000) / 1000;
}
