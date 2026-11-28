import { shouldGenerateQueriesWithLlm, getLlmConfig } from "@/lib/config";
import { completeJson } from "@/lib/ai/complete";
import { promptsAllowed } from "@/lib/engines/budget";
import type { AuditInput, AuditQuery } from "@/lib/types";

const INTENTS: AuditQuery["intent"][] = ["best", "near_me", "hire", "emergency", "reviews"];

export function heuristicQueries(input: AuditInput): AuditQuery[] {
  const category = input.category.trim();
  const city = input.city.trim();
  const templates: AuditQuery[] = [
    {
      id: "best",
      intent: "best",
      branded: false,
      text: `best ${category} in ${city}`,
    },
    {
      id: "hire",
      intent: "hire",
      branded: false,
      text: `who should I call for ${category} near ${city}`,
    },
    {
      id: "top",
      intent: "best",
      branded: false,
      text: `top rated ${category} ${city}`,
    },
    {
      id: "emergency",
      intent: "emergency",
      branded: false,
      text: `emergency ${category} in ${city}`,
    },
    {
      id: "brand",
      intent: "reviews",
      branded: true,
      text: `${input.businessName.trim()} ${city} reviews`,
    },
  ];
  return templates;
}

/** Free audits stay on unbranded prompts. The paid pass may add one branded prompt if the cap allows. */
export function selectQueries(queries: AuditQuery[], depth: "free" | "full"): AuditQuery[] {
  const cap = promptsAllowed();
  const unbranded = queries.filter((query) => !query.branded);
  const branded = queries.filter((query) => query.branded);
  if (depth === "free") return unbranded.slice(0, Math.min(4, cap));
  const localCount = Math.max(1, Math.min(unbranded.length, cap - (branded.length > 0 && cap > 1 ? 1 : 0)));
  const local = unbranded.slice(0, localCount);
  const extra = branded.slice(0, Math.max(0, cap - local.length));
  return [...local, ...extra];
}

export async function generateQueries(
  input: AuditInput,
  depth: "free" | "full",
): Promise<{ queries: AuditQuery[]; source: string }> {
  const fallback = heuristicQueries(input);
  const selected = selectQueries(fallback, depth);
  const limit = selected.length;

  // The free pass stays on templates so the first result does not wait on a model.
  if (depth === "free" || !shouldGenerateQueriesWithLlm()) {
    return {
      queries: selected,
      source: "Template prompts for the category and city.",
    };
  }

  const llm = getLlmConfig();
  if (!llm.ok) return { queries: selected, source: "Template prompts for the category and city." };

  try {
    const parsed = await completeJson({
      config: llm,
      system:
        "You write the exact questions a local customer would type into an AI assistant. Return JSON only.",
      prompt: `Business category: ${input.category}\nCity: ${input.city}\nBusiness name: ${input.businessName}\nReturn {"queries":[{"id":"best","text":"...","branded":false}]} with ${limit} queries. The last one may be branded (reviews of the business). Do not mention that this is an audit.`,
    });
    const queries = normalizeLlmQueries(parsed, limit);
    if (queries.length >= 3) {
      return { queries, source: `Generated with ${llm.model}.` };
    }
  } catch {
    // Template prompts stay the source of truth when the model output is unusable.
  }
  return { queries: selected, source: "Template prompts for the category and city." };
}

function normalizeLlmQueries(payload: unknown, limit: number): AuditQuery[] {
  const record = payload && typeof payload === "object" ? (payload as { queries?: unknown }).queries : null;
  if (!Array.isArray(record)) return [];
  const queries: AuditQuery[] = [];
  for (const item of record) {
    if (!item || typeof item !== "object") continue;
    const row = item as { id?: unknown; text?: unknown; branded?: unknown; intent?: unknown };
    if (typeof row.text !== "string" || row.text.trim().length < 8) continue;
    const intent = INTENTS.includes(row.intent as AuditQuery["intent"])
      ? (row.intent as AuditQuery["intent"])
      : row.branded === true
        ? "reviews"
        : "best";
    queries.push({
      id: typeof row.id === "string" && row.id.trim() ? row.id.trim().slice(0, 32) : `q${queries.length + 1}`,
      text: row.text.trim().slice(0, 180),
      intent,
      branded: row.branded === true || intent === "reviews",
    });
    if (queries.length >= limit) break;
  }
  return queries;
}
