import type { AppConfig } from "@/lib/config";
import { generateQueries } from "@/lib/agent/queries";
import { planFixes, writeNarrative, type PlanContext } from "@/lib/agent/plan";
import type { Fix } from "@/lib/types";
import { z } from "zod";

const planSchema = z.object({
  narrative: z.string().min(40).max(1600),
  fixes: z
    .array(
      z.object({
        id: z.string().min(2).max(40),
        title: z.string().min(4).max(160),
        priority: z.enum(["high", "medium", "low"]),
        why: z.string().min(10).max(600),
        action: z.string().min(10).max(600),
      }),
    )
    .min(2)
    .max(8),
});

async function complete(config: AppConfig, system: string, user: string): Promise<string | null> {
  if (!config.plannerKey || !config.plannerUrl || config.mode !== "live") return null;
  const body = {
    model: config.plannerModel,
    temperature: 0.2,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  };
  try {
    const withFormat = await postChat(config, { ...body, response_format: { type: "json_object" } });
    if (withFormat) return withFormat;
    return await postChat(config, body);
  } catch {
    return null;
  }
}

async function postChat(config: AppConfig, body: unknown): Promise<string | null> {
  const response = await fetch(config.plannerUrl!, {
    method: "POST",
    signal: AbortSignal.timeout(20_000),
    headers: {
      authorization: `Bearer ${config.plannerKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = payload.choices?.[0]?.message?.content;
  return typeof content === "string" && content.trim() ? content : null;
}

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced?.[1] ?? text;
  return JSON.parse(raw);
}

export async function maybeRewriteQueries(
  config: AppConfig,
  category: string,
  area: string,
): Promise<{ queries: string[]; source: "template" | "llm" }> {
  const templates = generateQueries(category, area);
  if (config.mode !== "live" || config.queryGenerator !== "llm") {
    return { queries: templates, source: "template" };
  }
  const text = await complete(
    config,
    "Return JSON {\"queries\": string[]} with exactly 4 short local-intent questions a consumer would ask an assistant. Use the category and area. Do not add commentary.",
    `Category: ${category}\nArea: ${area}`,
  );
  if (!text) return { queries: templates, source: "template" };
  try {
    const parsed = z.object({ queries: z.array(z.string().min(8).max(160)).length(4) }).parse(extractJson(text));
    return { queries: parsed.queries.map((query) => query.trim()), source: "llm" };
  } catch {
    return { queries: templates, source: "template" };
  }
}

export async function maybeRewritePlan(
  config: AppConfig,
  context: PlanContext,
): Promise<{ narrative: string; fixes: Fix[]; source: "rules" | "llm" }> {
  const rules = { narrative: writeNarrative(context), fixes: planFixes(context), source: "rules" as const };
  if (config.mode !== "live" || !config.plannerKey) return rules;
  const findings = {
    business: context.businessName,
    city: context.city,
    category: context.category,
    score: context.score,
    engines: context.engines,
    competitors: context.competitors.slice(0, 5),
    website: {
      hasFaqContent: context.website.hasFaqContent,
      schemaTypes: context.website.schemaTypes,
      nap: context.website.nap,
      hasContact: context.website.hasContact,
      hasBooking: context.website.hasBooking,
      performance: context.website.performance,
      notes: context.website.notes,
    },
    google: context.google,
    yelp: context.yelp,
    queries: context.queries,
  };
  const text = await complete(
    config,
    "You write a fix plan for a local business from audit findings. Use only the numbers and facts in the JSON. Do not invent rankings, review counts, revenue, or customer results. Return JSON { narrative: string, fixes: { id, title, priority, why, action }[] }. priority is high, medium, or low. 4 to 7 fixes. Plain language.",
    JSON.stringify(findings),
  );
  if (!text) return rules;
  try {
    const parsed = planSchema.parse(extractJson(text));
    return { narrative: parsed.narrative.trim(), fixes: parsed.fixes, source: "llm" };
  } catch {
    return rules;
  }
}
