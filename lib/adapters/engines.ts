import type { AppConfig } from "@/lib/config";
import { ENGINE_IDS, ENGINE_LABELS, type EngineId, type RawAnswer } from "@/lib/types";

const SYSTEM =
  "Answer as you would for a consumer asking who to hire nearby. If you recommend businesses, use a numbered list of specific local businesses and one sentence each. If you are unsure, say so instead of inventing a business.";

async function openAiCompatible(input: {
  url: string;
  apiKey: string;
  model: string;
  query: string;
}): Promise<string> {
  const response = await fetch(input.url, {
    method: "POST",
    signal: AbortSignal.timeout(15_000),
    headers: {
      authorization: `Bearer ${input.apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: input.model,
      temperature: 0.2,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: input.query },
      ],
    }),
  });
  if (!response.ok) throw new Error(`Engine request failed (${response.status}).`);
  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = payload.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("Engine returned an empty answer.");
  return text;
}

async function gemini(config: AppConfig, query: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent?key=${encodeURIComponent(config.geminiKey ?? "")}`;
  const response = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(15_000),
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: `${SYSTEM}\n\nQuestion: ${query}` }] }],
    }),
  });
  if (!response.ok) throw new Error(`Gemini request failed (${response.status}).`);
  const payload = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("\n").trim();
  if (!text) throw new Error("Gemini returned an empty answer.");
  return text;
}

export async function askEngine(
  config: AppConfig,
  engine: EngineId,
  query: string,
  sampleText?: string,
): Promise<RawAnswer> {
  if (config.mode === "demo") {
    return {
      engine,
      query,
      text: sampleText ?? "",
      source: "sample",
      note: sampleText ? undefined : "No sample answer was prepared for this query.",
    };
  }

  try {
    if (engine === "chatgpt") {
      if (!config.plannerKey || !config.plannerUrl) return notConfigured(engine, query);
      const model = config.gatewayKey ? config.plannerModel : config.plannerModel;
      const text = await openAiCompatible({
        url: config.plannerUrl,
        apiKey: config.plannerKey,
        model,
        query,
      });
      return { engine, query, text, source: "live" };
    }
    if (engine === "perplexity") {
      if (!config.perplexityKey) return notConfigured(engine, query);
      const text = await openAiCompatible({
        url: "https://api.perplexity.ai/chat/completions",
        apiKey: config.perplexityKey,
        model: config.perplexityModel,
        query,
      });
      return { engine, query, text, source: "live" };
    }
    if (engine === "gemini") {
      if (!config.geminiKey) return notConfigured(engine, query);
      return { engine, query, text: await gemini(config, query), source: "live" };
    }
    if (engine === "grok") {
      if (!config.xaiKey) return notConfigured(engine, query);
      const text = await openAiCompatible({
        url: "https://api.x.ai/v1/chat/completions",
        apiKey: config.xaiKey,
        model: config.xaiModel,
        query,
      });
      return { engine, query, text, source: "live" };
    }
    return notConfigured(engine, query);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Engine call failed.";
    return { engine, query, text: "", source: "error", note: message };
  }
}

function notConfigured(engine: EngineId, query: string): RawAnswer {
  return {
    engine,
    query,
    text: "",
    source: "not_configured",
    note: `${ENGINE_LABELS[engine]} has no API key on this server.`,
  };
}

export function engineIds(): EngineId[] {
  return [...ENGINE_IDS];
}
