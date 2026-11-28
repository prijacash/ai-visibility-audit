import type { ParsedMention } from "@/lib/types";

const STOP = new Set([
  "the",
  "and",
  "for",
  "llc",
  "inc",
  "co",
  "company",
  "services",
  "service",
  "studio",
]);

export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function namesMatch(haystack: string, business: string): boolean {
  const needle = normalizeName(business);
  const text = normalizeName(haystack);
  if (!needle || !text) return false;
  if (text === needle || text.includes(needle)) return true;
  const tokens = needle.split(" ").filter((token) => token.length > 2 && !STOP.has(token));
  if (tokens.length < 2) return false;
  const words = new Set(text.split(" "));
  return tokens.every((token) => words.has(token));
}

export function cleanListName(raw: string): string | null {
  let name = raw.split(/\s[—–-]\s/)[0] ?? raw;
  name = name.split(":")[0] ?? name;
  name = name.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  name = name.replace(/[.]+$/g, "").trim();
  const words = name.split(" ").filter(Boolean);
  if (words.length < 1 || words.length > 8) return null;
  if (!/[A-Za-z]/.test(name)) return null;
  return name;
}

/**
 * Read an assistant answer for a numbered or bulleted recommendation list.
 * Position is 1-based among list items. A mention outside a list has no position.
 */
export function parseAnswer(text: string, businessName: string): ParsedMention {
  const items: { position: number; name: string }[] = [];
  for (const line of text.split(/\n/)) {
    const match = line.trim().match(/^(?:\d{1,2}[.)]\s+|[-*•]\s+)(.+)$/);
    if (!match) continue;
    const name = cleanListName(match[1] ?? "");
    if (!name) continue;
    items.push({ position: items.length + 1, name });
  }

  const mentionedItem = items.find((item) => namesMatch(item.name, businessName));
  const mentionedInline = !mentionedItem && namesMatch(text, businessName);
  const seen = new Set<string>();
  const competitors: string[] = [];
  for (const item of items) {
    if (namesMatch(item.name, businessName)) continue;
    const key = normalizeName(item.name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    competitors.push(item.name);
  }

  return {
    mentioned: Boolean(mentionedItem) || mentionedInline,
    position: mentionedItem ? mentionedItem.position : null,
    competitors,
  };
}

export function tallyCompetitors(
  answers: { competitors: string[] }[],
): { name: string; mentions: number }[] {
  const map = new Map<string, { name: string; mentions: number }>();
  for (const answer of answers) {
    const seen = new Set<string>();
    for (const name of answer.competitors) {
      const key = normalizeName(name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const current = map.get(key);
      if (current) current.mentions += 1;
      else map.set(key, { name, mentions: 1 });
    }
  }
  return [...map.values()].sort(
    (a, b) => b.mentions - a.mentions || a.name.localeCompare(b.name),
  );
}
