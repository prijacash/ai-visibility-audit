function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function readChatCompletion(payload: unknown): { text: string; citations: string[] } {
  const record = asRecord(payload);
  const choices = record?.choices;
  const first = Array.isArray(choices) ? asRecord(choices[0]) : null;
  const message = asRecord(first?.message);
  const text = typeof message?.content === "string" ? message.content.trim() : "";
  const citations = Array.isArray(record?.citations)
    ? record.citations.filter((item): item is string => typeof item === "string")
    : [];
  if (!text) throw new Error("The model returned an empty answer.");
  return { text, citations };
}

function pushUrl(urls: string[], value: unknown) {
  if (typeof value === "string" && value.startsWith("http") && !urls.includes(value)) urls.push(value);
}

/**
 * Reads a Responses API payload. Text comes from output_text parts.
 * Citations come from url_citation annotations and from web search sources.
 */
export function readOpenAiResponse(payload: unknown): { text: string; citations: string[] } {
  const record = asRecord(payload);
  const output = Array.isArray(record?.output) ? record.output : [];
  const lines: string[] = [];
  const citations: string[] = [];
  for (const item of output) {
    const row = asRecord(item);
    if (!row) continue;
    if (row.type === "web_search_call") {
      const action = asRecord(row.action);
      const sources = Array.isArray(action?.sources) ? action.sources : [];
      for (const source of sources) {
        const entry = asRecord(source);
        pushUrl(citations, entry?.url ?? entry?.link);
      }
    }
    const content = Array.isArray(row.content) ? row.content : [];
    for (const part of content) {
      const block = asRecord(part);
      if (!block) continue;
      if (typeof block.text === "string" && (block.type === "output_text" || block.type === "text")) {
        lines.push(block.text);
      }
      const annotations = Array.isArray(block.annotations) ? block.annotations : [];
      for (const annotation of annotations) {
        const note = asRecord(annotation);
        if (note?.type === "url_citation") pushUrl(citations, note.url);
      }
    }
  }
  const text = lines.join("\n").trim();
  if (!text) throw new Error("ChatGPT returned an empty answer.");
  return { text, citations };
}

export function readGemini(payload: unknown): { text: string; citations: string[] } {
  const record = asRecord(payload);
  const candidates = record?.candidates;
  const first = Array.isArray(candidates) ? asRecord(candidates[0]) : null;
  const content = asRecord(first?.content);
  const parts = Array.isArray(content?.parts) ? content.parts : [];
  const text = parts
    .map((part) => {
      const row = asRecord(part);
      return typeof row?.text === "string" ? row.text : "";
    })
    .join("\n")
    .trim();
  if (!text) throw new Error("Gemini returned an empty answer.");
  return { text, citations: [] };
}

type TextBlock = { snippet?: unknown; text?: unknown; list?: unknown };

export function readAiOverview(payload: unknown): { text: string; citations: string[] } | null {
  const record = asRecord(payload);
  const overview = asRecord(record?.ai_overview);
  if (!overview) return null;
  const blocks = Array.isArray(overview.text_blocks) ? overview.text_blocks : [];
  const lines: string[] = [];
  for (const block of blocks) {
    const row = asRecord(block) as TextBlock | null;
    if (!row) continue;
    if (typeof row.snippet === "string") lines.push(row.snippet);
    else if (typeof row.text === "string") lines.push(row.text);
    if (Array.isArray(row.list)) {
      row.list.forEach((item, index) => {
        const entry = asRecord(item);
        const snippet = typeof entry?.snippet === "string" ? entry.snippet : typeof entry?.title === "string" ? entry.title : "";
        if (snippet) lines.push(`${index + 1}. ${snippet}`);
      });
    }
  }
  const text = lines.join("\n").trim();
  if (!text) return null;
  const references = Array.isArray(overview.references) ? overview.references : [];
  const citations = references
    .map((reference) => asRecord(reference)?.link)
    .filter((link): link is string => typeof link === "string");
  return { text, citations };
}
