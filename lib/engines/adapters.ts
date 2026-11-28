import { enabledEngines, engineKeys, readEnv } from "@/lib/config";
import { readAiOverview, readChatCompletion, readGemini, readOpenAiResponse } from "@/lib/engines/read";
import { fetchJson } from "@/lib/http";
import { ENGINE_LABELS, type EngineId } from "@/lib/types";

const SYSTEM = [
  "You are answering a consumer who is looking for a local business.",
  "When you recommend businesses, use a numbered list with the business name first on each line.",
  "Do not assume a relationship with any specific company the user did not name.",
  "Answer briefly.",
].join(" ");

export type EngineAdapter = {
  id: EngineId;
  label: string;
  configured(): boolean;
  ask(query: string): Promise<{ text: string; citations: string[] }>;
};

/**
 * The consumer's question is the user message. The audited business name is
 * not included, or the model would mention it because we asked.
 */
async function openAiCompatible(options: {
  url: string;
  apiKey: string;
  model: string;
  query: string;
}): Promise<{ text: string; citations: string[] }> {
  const payload = await fetchJson(options.url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${options.apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: options.model,
      temperature: 0.2,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: options.query },
      ],
    }),
  });
  return readChatCompletion(payload);
}

function chatgptAdapter(): EngineAdapter {
  return {
    id: "chatgpt",
    label: ENGINE_LABELS.chatgpt,
    configured: () => Boolean(engineKeys().openai),
    ask: async (query) => {
      const tool = readEnv("OPENAI_WEB_SEARCH_TOOL") ?? "web_search";
      const payload = await fetchJson("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          authorization: `Bearer ${engineKeys().openai ?? ""}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: readEnv("OPENAI_MODEL") ?? "gpt-4.1-mini",
          tools: [{ type: tool }],
          instructions: SYSTEM,
          input: query,
        }),
      });
      return readOpenAiResponse(payload);
    },
  };
}

function perplexityAdapter(): EngineAdapter {
  return {
    id: "perplexity",
    label: ENGINE_LABELS.perplexity,
    configured: () => Boolean(engineKeys().perplexity),
    ask: (query) =>
      openAiCompatible({
        url: "https://api.perplexity.ai/chat/completions",
        apiKey: engineKeys().perplexity ?? "",
        model: readEnv("PERPLEXITY_MODEL") ?? "sonar",
        query,
      }),
  };
}

function geminiAdapter(): EngineAdapter {
  return {
    id: "gemini",
    label: ENGINE_LABELS.gemini,
    configured: () => Boolean(engineKeys().gemini),
    ask: async (query) => {
      const key = engineKeys().gemini ?? "";
      const model = readEnv("GEMINI_MODEL") ?? "gemini-2.0-flash";
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
      const payload = await fetchJson(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: `${SYSTEM}\n\nQuestion: ${query}` }] }],
        }),
      });
      return readGemini(payload);
    },
  };
}

function grokAdapter(): EngineAdapter {
  return {
    id: "grok",
    label: ENGINE_LABELS.grok,
    configured: () => Boolean(engineKeys().xai),
    ask: (query) =>
      openAiCompatible({
        url: "https://api.x.ai/v1/chat/completions",
        apiKey: engineKeys().xai ?? "",
        model: readEnv("XAI_MODEL") ?? "grok-3-mini",
        query,
      }),
  };
}

/**
 * Google does not offer a public AI Overviews API. This adapter reads the
 * ai_overview field from a SerpApi Google search. Outscraper covers listings;
 * it is not wired for AI Overviews until that response shape is chosen.
 */
function googleAioAdapter(): EngineAdapter {
  return {
    id: "google_aio",
    label: ENGINE_LABELS.google_aio,
    configured: () => Boolean(engineKeys().serpapi),
    ask: async (query) => {
      const key = engineKeys().serpapi ?? "";
      const endpoint = new URL("https://serpapi.com/search.json");
      endpoint.searchParams.set("engine", "google");
      endpoint.searchParams.set("q", query);
      endpoint.searchParams.set("api_key", key);
      const payload = await fetchJson(endpoint.toString(), { method: "GET" });
      const overview = readAiOverview(payload);
      if (!overview) {
        throw new Error("SerpApi returned no AI Overview for this query.");
      }
      return overview;
    },
  };
}

export function liveAdapters(): EngineAdapter[] {
  const enabled = new Set(enabledEngines());
  return [
    chatgptAdapter(),
    perplexityAdapter(),
    geminiAdapter(),
    googleAioAdapter(),
    grokAdapter(),
  ].filter((adapter) => enabled.has(adapter.id));
}
