import { excerpt, mentionsBusiness } from "@/lib/text";
import type { MentionParse } from "@/lib/types";

const LIST_LINE = /^\s*(?:(\d+)[.)]\s+|[-*•]\s+)(.+)$/;

type ListItem = {
  position: number;
  text: string;
  name: string;
};

function itemName(text: string): string {
  const spaced = text.split(/\s+[—–-]\s+/)[0] ?? text;
  const colon = spaced.split(":");
  if (colon.length > 1 && colon[0].length <= 60) return colon[0].trim();
  return spaced.trim();
}

export function extractListItems(text: string): ListItem[] {
  const items: ListItem[] = [];
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(LIST_LINE);
    if (!match) continue;
    const body = match[2].trim();
    if (!body) continue;
    const written = match[1] ? Number(match[1]) : items.length + 1;
    items.push({
      position: Number.isFinite(written) ? written : items.length + 1,
      text: body,
      name: itemName(body),
    });
  }
  return items;
}

function sentenceExcerpt(text: string, businessName: string): string | null {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const hit = sentences.find((sentence) => mentionsBusiness(sentence, businessName));
  return hit ? excerpt(hit) : null;
}

export function parseMention(text: string, businessName: string): MentionParse {
  const items = extractListItems(text);
  const hit = items.find((item) => mentionsBusiness(item.text, businessName));

  if (hit) {
    return {
      mentioned: true,
      position: hit.position,
      excerpt: excerpt(hit.text),
      competitors: items
        .filter((item) => item.position !== hit.position)
        .filter((item) => !mentionsBusiness(item.name, businessName))
        .map((item) => ({ name: item.name, position: item.position })),
    };
  }

  if (items.length > 0) {
    return {
      mentioned: false,
      position: null,
      excerpt: null,
      competitors: items
        .filter((item) => !mentionsBusiness(item.name, businessName))
        .map((item) => ({ name: item.name, position: item.position })),
    };
  }

  if (mentionsBusiness(text, businessName)) {
    return {
      mentioned: true,
      position: null,
      excerpt: sentenceExcerpt(text, businessName),
      competitors: [],
    };
  }

  return { mentioned: false, position: null, excerpt: null, competitors: [] };
}
