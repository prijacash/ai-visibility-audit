import { assess } from "@/lib/agent/assess";
import { generateQueries } from "@/lib/agent/queries";
import { planFixes, writeNarrative } from "@/lib/agent/plan";
import { configuredEngines, getConfig, type AppConfig } from "@/lib/config";
import { findFixture, fixtureAnswers, fixtureLabel, type Fixture } from "@/lib/demo/catalog";
import { synthesizeCorpus } from "@/lib/demo/synthesize";
import { askEngine, engineIds } from "@/lib/adapters/engines";
import { lookupAiOverview, lookupGoogle, lookupYelp } from "@/lib/adapters/directories";
import { maybeRewritePlan, maybeRewriteQueries } from "@/lib/adapters/llm";
import { auditLiveWebsite } from "@/lib/adapters/website";
import { priceCents } from "@/lib/pricing";
import { newAuditId } from "@/lib/ids";
import {
  AuditError,
  ENGINE_LABELS,
  type AgentStep,
  type AuditCache,
  type AuditInput,
  type FreeAudit,
  type FullReport,
  type ProfileSnapshot,
  type RawAnswer,
  type StoredAudit,
  type WebsiteAudit,
} from "@/lib/types";

type Corpus = {
  queries: string[];
  answers: RawAnswer[];
  website: WebsiteAudit;
  google: ProfileSnapshot;
  yelp: ProfileSnapshot;
  sample: boolean;
  sampleLabel: string | null;
};

function corpusFor(input: AuditInput): Corpus | null {
  const fixture = findFixture(input);
  if (fixture) return corpusFromFixture(fixture);
  return null;
}

function corpusFromFixture(fixture: Fixture): Corpus {
  return {
    queries: generateQueries(fixture.business.category, fixture.business.city),
    answers: fixtureAnswers(fixture),
    website: { ...fixture.website, url: fixture.business.website },
    google: fixture.google,
    yelp: fixture.yelp,
    sample: true,
    sampleLabel: fixtureLabel(fixture),
  };
}

export async function runFreeAudit(input: AuditInput, options?: { id?: string; now?: string }): Promise<StoredAudit> {
  const config = getConfig();
  const id = options?.id ?? newAuditId();
  const createdAt = options?.now ?? new Date().toISOString();
  const trace: AgentStep[] = [];
  const cache = await collect(config, input, trace, false);

  const assessment = assess({
    businessName: input.name,
    city: input.city,
    category: input.category,
    queries: cache.queries,
    answers: cache.answers,
    website: cache.website,
    google: cache.google,
    yelp: cache.yelp,
  });
  trace.push({
    tool: "parse_mentions",
    summary: `${assessment.score.mentions} mentions in ${assessment.score.answersScored} scored answers.`,
    source: "rules",
    ok: true,
  });
  trace.push({
    tool: "score",
    summary: `Overall ${assessment.score.overall}. Mention ${assessment.score.mention}, position ${assessment.score.position}, coverage ${assessment.score.coverage}, presence ${assessment.score.presence}.`,
    source: "rules",
    ok: true,
  });
  trace.push({
    tool: "write_fix_plan",
    summary: `${assessment.fixes.length} fixes. The free result shows the first two.`,
    source: "rules",
    ok: true,
  });

  const sample = config.mode === "demo";
  const sampleLabel =
    config.mode === "demo"
      ? (corpusFor(input)?.sampleLabel ??
        synthesizeCorpus(input).sampleLabel)
      : null;

  const free: FreeAudit = {
    id,
    createdAt,
    mode: config.mode,
    sample,
    sampleLabel,
    business: {
      name: input.name,
      city: input.city,
      category: input.category,
      website: input.website,
      email: input.email,
    },
    score: assessment.score,
    engines: assessment.engines,
    competitors: assessment.competitors.slice(0, 5),
    topFixes: assessment.fixes.slice(0, 2),
    queries: cache.queries,
    trace,
    price: { variant: input.variant, cents: priceCents(input.variant, config.prices) },
  };

  return {
    id,
    createdAt,
    input,
    cache,
    free,
    paid: false,
  };
}

export async function runFullAudit(stored: StoredAudit): Promise<FullReport> {
  const config = getConfig();
  const trace: AgentStep[] = [];
  let cache = stored.cache;
  if (config.mode === "live") {
    const withSpeed = await auditLiveWebsite(
      config,
      { url: stored.input.website, name: stored.input.name, city: stored.input.city },
      true,
    );
    cache = { ...cache, website: withSpeed.fetched ? withSpeed : cache.website };
    trace.push({
      tool: "audit_website",
      summary: withSpeed.pageSpeedNote ?? "Website re-checked for the full report.",
      source: "pagespeed",
      ok: true,
    });
  } else {
    trace.push({
      tool: "audit_website",
      summary: "Reused the sample website audit.",
      source: "sample",
      ok: true,
    });
    trace.push({
      tool: "query_engines",
      summary: "Reused the sample assistant answers from the free audit.",
      source: "sample",
      ok: true,
    });
  }

  const assessment = assess({
    businessName: stored.input.name,
    city: stored.input.city,
    category: stored.input.category,
    queries: cache.queries,
    answers: cache.answers,
    website: cache.website,
    google: cache.google,
    yelp: cache.yelp,
  });
  trace.push({
    tool: "parse_mentions",
    summary: `${assessment.score.mentions} mentions in ${assessment.score.answersScored} scored answers.`,
    source: "rules",
    ok: true,
  });
  trace.push({
    tool: "score",
    summary: `Overall ${assessment.score.overall}.`,
    source: "rules",
    ok: true,
  });

  const planned = await maybeRewritePlan(config, assessment.context);
  const fixes = planned.source === "llm" ? planned.fixes : planFixes(assessment.context);
  const narrative = planned.source === "llm" ? planned.narrative : writeNarrative(assessment.context);
  trace.push({
    tool: "write_fix_plan",
    summary:
      planned.source === "llm"
        ? "The planner model rewrote the narrative and the fix list."
        : "Rules wrote the narrative and the ordered fix list.",
    source: planned.source,
    ok: true,
  });

  return {
    ...stored.free,
    createdAt: stored.free.createdAt,
    score: assessment.score,
    engines: assessment.engines,
    competitors: assessment.competitors.slice(0, 8),
    topFixes: fixes.slice(0, 2),
    queries: cache.queries,
    trace: [...stored.free.trace, ...trace],
    answers: assessment.answers.map((answer) => ({ ...answer, text: answer.text.slice(0, 900) })),
    website: cache.website,
    google: cache.google,
    yelp: cache.yelp,
    fixes,
    narrative,
    planSource: planned.source,
  };
}

async function collect(
  config: AppConfig,
  input: AuditInput,
  trace: AgentStep[],
  includePageSpeed: boolean,
): Promise<AuditCache> {
  if (config.mode === "live" && configuredEngines(config).length === 0) {
    throw new AuditError(
      "Live mode is on, but none of the assistant adapters have a key. Unset AUDIT_MODE or add a key.",
    );
  }

  const fixture = config.mode === "demo" ? findFixture(input) : undefined;
  const synthetic = config.mode === "demo" && !fixture ? synthesizeCorpus(input) : null;

  const generated = fixture
    ? { queries: generateQueries(fixture.business.category, fixture.business.city), source: "template" as const }
    : synthetic
      ? { queries: synthetic.queries, source: "template" as const }
      : await maybeRewriteQueries(config, input.category, input.city);
  trace.push({
    tool: "generate_queries",
    summary: generated.queries.join(" · "),
    source: generated.source,
    ok: true,
  });

  const sampleByKey = new Map<string, string>();
  for (const answer of fixture ? fixtureAnswers(fixture, input.name) : (synthetic?.answers ?? [])) {
    sampleByKey.set(`${answer.engine}::${answer.query}`, answer.text);
  }

  const answers: RawAnswer[] = [];
  await Promise.all(
    engineIds().map(async (engine) => {
      const rows = await Promise.all(
        generated.queries.map(async (query) => {
          if (engine === "google_aio" && config.mode === "live") {
            if (config.directoryProvider === "none") {
              return askEngine(config, engine, query);
            }
            try {
              const overview = await lookupAiOverview(config, query);
              if (!overview) return askEngine(config, engine, query);
              return {
                engine,
                query,
                text: overview.text,
                source: "live" as const,
                note: overview.note,
              };
            } catch (error) {
              return {
                engine,
                query,
                text: "",
                source: "error" as const,
                note: error instanceof Error ? error.message : "AI Overview lookup failed.",
              };
            }
          }
          return askEngine(config, engine, query, sampleByKey.get(`${engine}::${query}`));
        }),
      );
      answers.push(...rows);
    }),
  );
  answers.sort((a, b) => engineIds().indexOf(a.engine) - engineIds().indexOf(b.engine) || a.query.localeCompare(b.query));

  const liveCount = answers.filter((answer) => answer.source === "live").length;
  const sampleCount = answers.filter((answer) => answer.source === "sample").length;
  trace.push({
    tool: "query_engines",
    summary: `${answers.length} answers across ${ENGINE_LABELS.chatgpt}, Perplexity, Gemini, Google AI Overviews, and Grok.`,
    source: sampleCount && !liveCount ? "sample" : liveCount ? "live" : "not_configured",
    ok: answers.some((answer) => answer.source === "sample" || answer.source === "live"),
  });

  let website: WebsiteAudit;
  let google: ProfileSnapshot;
  let yelp: ProfileSnapshot;
  if (fixture) {
    website = fixture.website;
    google = fixture.google;
    yelp = fixture.yelp;
    trace.push({
      tool: "audit_website",
      summary: "Sample website findings for the fictional business.",
      source: "sample",
      ok: true,
    });
    trace.push({
      tool: "fetch_profiles",
      summary: "Sample Google Business and Yelp profiles.",
      source: "sample",
      ok: true,
    });
  } else if (synthetic) {
    website = synthetic.website;
    google = synthetic.google;
    yelp = synthetic.yelp;
    trace.push({
      tool: "audit_website",
      summary: "Fictional website findings. The live site was not fetched.",
      source: "sample",
      ok: true,
    });
    trace.push({
      tool: "fetch_profiles",
      summary: "Fictional directory findings. No directory API was called.",
      source: "sample",
      ok: true,
    });
  } else {
    website = await auditLiveWebsite(
      config,
      { url: input.website, name: input.name, city: input.city },
      includePageSpeed,
    );
    trace.push({
      tool: "audit_website",
      summary: website.fetched
        ? `Fetched the page. Schema: ${website.schemaTypes.join(", ") || "none"}.`
        : (website.notes[0] ?? "Website fetch failed."),
      source: "fetch",
      ok: website.fetched,
    });
    [google, yelp] = await Promise.all([
      lookupGoogle(config, input),
      lookupYelp(config, input),
    ]);
    trace.push({
      tool: "fetch_profiles",
      summary: `Google ${google.status}. Yelp ${yelp.status}.`,
      source: config.directoryProvider === "none" ? "not_configured" : config.directoryProvider,
      ok: google.status !== "error" || yelp.status !== "error",
    });
  }

  return { queries: generated.queries, answers, website, google, yelp };
}
