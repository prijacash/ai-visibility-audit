import { parseAnswer, tallyCompetitors } from "@/lib/agent/parse";
import { planFixes, writeNarrative, type PlanContext } from "@/lib/agent/plan";
import { presenceFrom, scoreAudit } from "@/lib/agent/score";
import {
  ENGINE_IDS,
  ENGINE_LABELS,
  type EngineSummary,
  type Fix,
  type ProfileSnapshot,
  type RawAnswer,
  type ScoreBreakdown,
  type ScoredAnswer,
  type WebsiteAudit,
} from "@/lib/types";

export type Assessment = {
  answers: ScoredAnswer[];
  engines: EngineSummary[];
  competitors: ReturnType<typeof tallyCompetitors>;
  score: ScoreBreakdown;
  fixes: Fix[];
  narrative: string;
  context: PlanContext;
};

export function assess(input: {
  businessName: string;
  city: string;
  category: string;
  queries: string[];
  answers: RawAnswer[];
  website: WebsiteAudit;
  google: ProfileSnapshot;
  yelp: ProfileSnapshot;
}): Assessment {
  const answers: ScoredAnswer[] = input.answers.map((answer) => ({
    ...answer,
    text: answer.text.slice(0, 4000),
    ...parseAnswer(answer.text, input.businessName),
  }));
  const scored = answers.filter((answer) => answer.source === "sample" || answer.source === "live");
  const score = scoreAudit({
    answers: scored.map((answer) => ({
      engine: answer.engine,
      mentioned: answer.mentioned,
      position: answer.position,
    })),
    presence: presenceFrom(input.website, input.google, input.yelp),
  });
  const engines = summarize(answers);
  const competitors = tallyCompetitors(scored);
  const context: PlanContext = {
    businessName: input.businessName,
    city: input.city,
    category: input.category,
    score,
    engines,
    competitors,
    website: input.website,
    google: input.google,
    yelp: input.yelp,
    queries: input.queries,
  };
  return {
    answers,
    engines,
    competitors,
    score,
    fixes: planFixes(context),
    narrative: writeNarrative(context),
    context,
  };
}

function summarize(answers: ScoredAnswer[]): EngineSummary[] {
  return ENGINE_IDS.map((engine) => {
    const rows = answers.filter((answer) => answer.engine === engine);
    const scored = rows.filter((answer) => answer.source === "sample" || answer.source === "live");
    const mentions = scored.filter((answer) => answer.mentioned);
    const positions = mentions
      .map((answer) => answer.position)
      .filter((position): position is number => position != null);
    const notes = rows.map((answer) => answer.note).filter((note): note is string => Boolean(note));
    let status: EngineSummary["status"] = "not_mentioned";
    if (rows.length === 0 || rows.every((answer) => answer.source === "not_configured")) {
      status = "not_configured";
    } else if (scored.length === 0) {
      status = "unavailable";
    } else if (mentions.length > 0) {
      status = "mentioned";
    }
    return {
      engine,
      label: ENGINE_LABELS[engine],
      status,
      mentionCount: mentions.length,
      queryCount: scored.length,
      bestPosition: positions.length ? Math.min(...positions) : null,
      note: notes[0] ?? null,
    };
  });
}
