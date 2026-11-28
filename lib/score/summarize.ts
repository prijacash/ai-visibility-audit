import { uniqueInOrder } from "@/lib/text";
import {
  ENGINE_LABELS,
  type EngineId,
  type EngineSummary,
  type StoredMention,
} from "@/lib/types";

export function summarizeEngines(
  mentions: StoredMention[],
  engines: EngineId[],
  errors: Partial<Record<EngineId, string>> = {},
): EngineSummary[] {
  return engines.map((engine) => {
    const rows = mentions.filter((mention) => mention.engine === engine && !mention.branded);
    const hits = rows.filter((mention) => mention.mentioned);
    const positions = hits
      .map((mention) => mention.position)
      .filter((position): position is number => position != null);
    const competitors = uniqueInOrder(
      rows.flatMap((mention) =>
        mention.competitors
          .slice()
          .sort((left, right) => left.position - right.position)
          .map((competitor) => competitor.name),
      ),
    ).slice(0, 4);

    if (rows.length === 0) {
      return {
        engine,
        label: ENGINE_LABELS[engine],
        status: "unchecked",
        mentionCount: 0,
        queryCount: 0,
        bestPosition: null,
        competitors: [],
        detail: errors[engine] ?? "This engine was not queried.",
      };
    }

    return {
      engine,
      label: ENGINE_LABELS[engine],
      status: hits.length > 0 ? "mentioned" : "absent",
      mentionCount: hits.length,
      queryCount: rows.length,
      bestPosition: positions.length > 0 ? Math.min(...positions) : hits.length > 0 ? null : null,
      competitors,
    };
  });
}

export function leadingCompetitor(engines: EngineSummary[]): string | null {
  const counts = new Map<string, { name: string; count: number }>();
  for (const engine of engines) {
    for (const name of engine.competitors) {
      const key = name.toLowerCase();
      const current = counts.get(key);
      if (current) current.count += 1;
      else counts.set(key, { name, count: 1 });
    }
  }
  const ranked = [...counts.values()].sort(
    (left, right) => right.count - left.count || left.name.localeCompare(right.name),
  );
  return ranked[0]?.name ?? null;
}

export function buildVerdict(options: {
  businessName: string;
  city: string;
  category: string;
  overall: number;
  insufficient: boolean;
  leader: string | null;
  channel?: string;
}): string {
  const { businessName, city, category, overall, insufficient, leader } = options;
  const channel = options.channel ?? "ChatGPT";
  if (insufficient) {
    return `${channel} did not return enough answers to score this business.`;
  }
  if (channel === "ChatGPT") {
    if (overall >= 75) return `${businessName} shows up in most ChatGPT answers for ${city}.`;
    if (overall >= 45 && leader) {
      return `ChatGPT sometimes names ${businessName} in ${city}. ${leader} is still ahead where you are missing.`;
    }
    if (leader) return `ChatGPT rarely recommends ${businessName} in ${city}. ${leader} is named instead.`;
    return `ChatGPT is not naming ${businessName} for ${category} searches in ${city}.`;
  }
  if (overall >= 75) {
    return `${businessName} shows up in most of these AI answers for ${city}.`;
  }
  if (overall >= 45 && leader) {
    return `${businessName} appears in some AI answers for ${city}. ${leader} is still ahead where you are missing.`;
  }
  if (leader) {
    return `AI assistants rarely recommend ${businessName} in ${city}. ${leader} is named instead.`;
  }
  return `AI assistants are not naming ${businessName} for ${category} searches in ${city}.`;
}
