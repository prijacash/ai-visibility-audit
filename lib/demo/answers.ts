import type { EngineId } from "@/lib/types";

export type Placement = number | "omit";

export type AnswerGrid = Record<string, Partial<Record<EngineId, Placement>>>;

const INTROS: Record<EngineId, string> = {
  chatgpt: "I would start the comparison with this short list:",
  perplexity: "Pages that discuss this search tend to name these businesses:",
  gemini: "Based on public local information, these are the names that come up:",
  google_aio: "People comparing options in this area most often see:",
  grok: "A practical shortlist for this request:",
};

export function formatRankedAnswer(
  engine: EngineId,
  items: { name: string; blurb: string }[],
): string {
  const lines = items.map((item, index) => `${index + 1}. ${item.name} — ${item.blurb}`);
  return `${INTROS[engine]}\n${lines.join("\n")}`;
}

export function rankedItems(options: {
  business: string;
  businessBlurb: string;
  competitors: { name: string; blurb: string }[];
  position: Placement;
}): { name: string; blurb: string }[] {
  if (options.position === "omit") {
    return options.competitors.slice(0, 3);
  }
  const items: { name: string; blurb: string }[] = [];
  let competitorIndex = 0;
  const length = Math.max(options.position, 1);
  for (let slot = 1; slot <= length; slot += 1) {
    if (slot === options.position) {
      items.push({ name: options.business, blurb: options.businessBlurb });
    } else {
      const competitor = options.competitors[competitorIndex];
      competitorIndex += 1;
      if (competitor) items.push(competitor);
    }
  }
  return items;
}
