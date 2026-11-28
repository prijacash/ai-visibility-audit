import { ENGINE_LABELS, type EngineId } from "@/lib/types";

const INTROS: Record<EngineId, string> = {
  chatgpt: "A few local companies come up for this.",
  perplexity: "Local roundups and reviews point to these names.",
  gemini: "These are the businesses that surface for this question.",
  google_aio: "Businesses mentioned alongside this search:",
  grok: "A short list of shops that get named:",
};

export function renderAnswer(input: {
  engine: EngineId;
  query: string;
  city: string;
  category: string;
  business: string;
  competitors: string[];
  position: number | null;
  queryIndex: number;
}): string {
  const slots = input.position == null ? 4 : Math.max(input.position - 1, 3);
  const lead = input.competitors[0];
  const rest = input.competitors.slice(1);
  const shift = input.queryIndex % Math.max(rest.length, 1);
  const rotated = [...rest.slice(shift), ...rest.slice(0, shift)];
  const picked = [lead, ...rotated].filter(Boolean).slice(0, slots);
  const rows = picked.map((name) => ({ name, ours: false }));
  if (input.position != null) {
    const index = Math.min(Math.max(input.position, 1), rows.length + 1) - 1;
    rows.splice(index, 0, { name: input.business, ours: true });
  }
  const lines = rows.map((row, index) => {
    const note = row.ours
      ? `Named for ${input.category} work in ${input.city}.`
      : `Listed for ${input.category} around ${input.city}.`;
    return `${index + 1}. ${row.name} — ${note}`;
  });
  return `${INTROS[input.engine]} Question: "${input.query}".\n${lines.join("\n")}\nConfirm the service area before you book. (${ENGINE_LABELS[input.engine]} sample)`;
}
