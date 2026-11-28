import type { LlmConfig } from "@/lib/config";
import { fetchJson } from "@/lib/http";
import { readChatCompletion } from "@/lib/engines/read";

export async function completeJson(options: {
  config: Extract<LlmConfig, { ok: true }>;
  system: string;
  prompt: string;
}): Promise<unknown> {
  const url =
    options.config.mode === "gateway"
      ? "https://ai-gateway.vercel.sh/v1/chat/completions"
      : "https://api.openai.com/v1/chat/completions";
  const payload = await fetchJson(
    url,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${options.config.apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: options.config.model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: options.system },
          { role: "user", content: options.prompt },
        ],
      }),
    },
    20_000,
  );
  const { text } = readChatCompletion(payload);
  return JSON.parse(text) as unknown;
}
