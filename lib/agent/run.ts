import { completeJson } from "@/lib/ai/complete";
import { enabledEngines, getLlmConfig, getMode, shouldRewritePlan } from "@/lib/config";
import { answersForGrid, answersForProfile, generatedProfile } from "@/lib/demo/build";
import { liveAdapters } from "@/lib/engines/adapters";
import { loadLiveLocal } from "@/lib/seo/live";
import { localPlan, localVerdict } from "@/lib/seo/plan";
import { overallLocalScore } from "@/lib/seo/score";
import { generatedLocalSeo, sampleLocalSeo } from "@/lib/seo/sample";
import { auditIdFor, matchProfile } from "@/lib/ids";
import { parseMention } from "@/lib/parse/mentions";
import { generateQueries, heuristicQueries, selectQueries } from "@/lib/queries/generate";
import { summarizeEngines } from "@/lib/score/summarize";
import { scoreVisibility } from "@/lib/score/visibility";
import { resolveListingProvider } from "@/lib/listings/providers";
import { auditWebsite } from "@/lib/website/audit";
import {
  ENGINE_LABELS,
  type AgentStep,
  type AuditInput,
  type AuditQuery,
  type AuditRecord,
  type EngineAnswer,
  type EngineId,
  type Fix,
  type ListingProfile,
  type StoredMention,
  type WebsiteAudit,
} from "@/lib/types";

export async function runAudit(input: AuditInput, depth: "free" | "full" = "free"): Promise<AuditRecord> {
  if (getMode() === "demo") return demoAudit(input);
  return liveAudit(input, depth);
}

/** Marketing sample. Always the fixture, even when the deployment is in live mode. */
export function showcaseAudit(input: AuditInput): AuditRecord {
  return demoAudit(input);
}

function demoAudit(input: AuditInput): AuditRecord {
  const subject = preparedInput(input);
  const queries = selectQueries(heuristicQueries(subject), "full");
  const profile = matchProfile(subject);
  const generated = profile ? null : generatedProfile(subject);
  const answers = profile
    ? answersForProfile(profile, queries)
    : answersForGrid({
        grid: generated!.grid,
        business: subject.businessName,
        businessBlurb: generated!.businessBlurb,
        competitors: generated!.competitors,
        queries,
        citations: generated!.citations,
      });
  const website = profile ? profile.website : generated!.website;
  const listings = profile ? profile.listings : generated!.listings;
  const steps: AgentStep[] = [
    {
      id: "queries",
      title: "Wrote local-intent prompts",
      detail: `${queries.filter((query) => !query.branded).length} local prompts for a ${subject.category} in ${subject.city}, plus a branded review prompt that is not part of the score.`,
      source: "Demo templates",
    },
    {
      id: "engines",
      title: "Asked ChatGPT",
      detail: "Prepared sample answers stand in for ChatGPT with web search. Other engines stay off unless ENABLED_ENGINES lists them.",
      source: "Demo fixtures",
    },
    {
      id: "parse",
      title: "Parsed mentions and competitors",
      detail: "Each answer was read for a ranked list and for the business name.",
      source: "Mention parser",
    },
    {
      id: "website",
      title: "Audited the website",
      detail: "PageSpeed, FAQ, schema, NAP, contact, and booking come from the sample profile.",
      source: "Demo website audit",
    },
    {
      id: "listings",
      title: "Checked Google Business and Yelp",
      detail: "Public profile fields come from the sample listing adapter.",
      source: "Demo listings",
    },
    {
      id: "score",
      title: "Scored visibility and ordered the fixes",
      detail: "Unbranded prompts only. The plan is the heuristic, with no model call.",
      source: "Heuristic plan",
    },
  ];
  return assemble({
    input: subject,
    mode: "demo",
    dataLabel: profile ? "prepared-sample" : "generated-sample",
    queries,
    answers,
    website,
    listings,
    steps,
    planSource: "heuristic",
    enginesAttempted: enabledEngines(),
    failure: null,
  });
}

async function liveAudit(input: AuditInput, depth: "free" | "full"): Promise<AuditRecord> {
  const generated = await generateQueries(input, depth);
  const adapters = liveAdapters().filter((adapter) => adapter.configured());
  const answers: EngineAnswer[] = [];
  await Promise.all(
    generated.queries.flatMap((query) =>
      adapters.map(async (adapter) => {
        try {
          const result = await adapter.ask(query.text);
          answers.push({
            engine: adapter.id,
            queryId: query.id,
            text: result.text,
            citations: result.citations,
            source: "live",
          });
        } catch (error) {
          answers.push({
            engine: adapter.id,
            queryId: query.id,
            text: "",
            citations: [],
            source: "live",
            error: error instanceof Error ? error.message : "The engine query failed.",
          });
        }
      }),
    ),
  );

  let website: WebsiteAudit | null = null;
  let websiteDetail = depth === "full" && !input.websiteUrl
    ? "No website was confirmed, so the page check was skipped."
    : "Skipped on the free pass. The full audit fetches the site and PageSpeed.";
  if (depth === "full" && input.websiteUrl) {
    try {
      website = await auditWebsite(input.websiteUrl, {
        businessName: input.businessName,
        category: input.category,
        city: input.city,
        pageUrl: input.websiteUrl,
      });
      websiteDetail = `Fetched ${input.websiteUrl} and PageSpeed Insights.`;
    } catch (error) {
      websiteDetail = error instanceof Error ? error.message : "The website audit failed.";
    }
  }

  let listings: ListingProfile[] = [];
  let listingDetail = "Skipped on the free pass.";
  if (depth === "full") {
    try {
      listings = await resolveListingProvider().lookup(input);
      listingDetail = "Google and Yelp lookups finished through the configured listing adapter.";
    } catch (error) {
      listingDetail = error instanceof Error ? error.message : "The listing lookup failed.";
    }
  }

  const attempted = adapters.map((adapter) => adapter.id);
  const errors = errorNotes(answers);
  let liveLocal = null;
  try {
    liveLocal = await loadLiveLocal(input, null, website, listings);
  } catch {
    liveLocal = null;
  }
  const base = assemble({
    input,
    mode: "live",
    dataLabel: "live",
    queries: generated.queries,
    answers,
    website,
    listings,
    steps: [
      {
        id: "queries",
        title: "Wrote local-intent prompts",
        detail: generated.source,
        source: generated.source.startsWith("Generated") ? "Language model" : "Templates",
      },
      {
        id: "engines",
        title: attempted.length === 1 && attempted[0] === "chatgpt" ? "Asked ChatGPT" : "Queried the enabled engines",
        detail:
          attempted.length === 0
            ? "No API key is set for the enabled engines, so nothing was queried."
            : `Asked ${attempted.map((id) => ENGINE_LABELS[id]).join(", ")} with web search where that adapter supports it.`,
        source: "Engine adapters",
      },
      {
        id: "parse",
        title: "Parsed mentions and competitors",
        detail: "Each successful answer was read for a ranked list and for the business name.",
        source: "Mention parser",
      },
      {
        id: "website",
        title: "Audited the website",
        detail: websiteDetail,
        source: depth === "full" ? "PageSpeed and on-page checks" : "Skipped",
      },
      {
        id: "listings",
        title: "Checked Google Business and Yelp",
        detail: listingDetail,
        source: depth === "full" ? "Listing adapter" : "Skipped",
      },
      {
        id: "score",
        title: "Scored visibility and ordered the fixes",
        detail: "Unbranded prompts only.",
        source: "Heuristic plan",
      },
    ],
    planSource: "heuristic",
    enginesAttempted: attempted.length > 0 ? attempted : enabledEngines(),
    errors,
    failure: null,
    local: liveLocal ?? undefined,
  });

  if (depth !== "full") return base;
  const rewritten = await rewritePlan(base.fixes, input);
  return { ...base, fixes: rewritten.fixes, planSource: rewritten.source };
}

function preparedInput(input: AuditInput): AuditInput {
  const profile = matchProfile(input);
  if (!profile) return input;
  return {
    ...profile.input,
    email: input.email,
    businessName: input.businessName || profile.input.businessName,
    city: input.city || profile.input.city,
    category: input.category || profile.input.category,
    websiteUrl: input.websiteUrl || profile.input.websiteUrl,
    googleBusinessUrl: input.googleBusinessUrl || profile.input.googleBusinessUrl,
    address: input.address,
    placeId: input.placeId,
    sampleId: input.sampleId || profile.input.sampleId,
  };
}

function assemble(options: {
  input: AuditInput;
  mode: AuditRecord["mode"];
  dataLabel: AuditRecord["dataLabel"];
  queries: AuditQuery[];
  answers: EngineAnswer[];
  website: WebsiteAudit | null;
  listings: ListingProfile[];
  steps: AgentStep[];
  planSource: AuditRecord["planSource"];
  enginesAttempted: EngineId[];
  errors?: Partial<Record<EngineId, string>>;
  failure: string | null;
  local?: import("@/lib/seo/types").LocalSeo;
}): AuditRecord {
  const mentions: StoredMention[] = [];
  for (const answer of options.answers) {
    if (answer.error) continue;
    const query = options.queries.find((item) => item.id === answer.queryId);
    const parsed = parseMention(answer.text, options.input.businessName);
    mentions.push({
      ...parsed,
      engine: answer.engine,
      queryId: answer.queryId,
      branded: query?.branded ?? false,
    });
  }
  const unbranded = mentions.filter((mention) => !mention.branded);
  const score = scoreVisibility(unbranded, options.enginesAttempted);
  const engines = summarizeEngines(unbranded, options.enginesAttempted, options.errors);
  const chatgptScore = score.insufficient ? null : score.overall;
  const seeded =
    options.local ??
    (options.mode === "demo"
      ? sampleLocalSeo(options.input.sampleId ?? "", chatgptScore) ?? generatedLocalSeo(options.input, chatgptScore)
      : generatedLocalSeo(options.input, chatgptScore));
  const local = options.local
    ? {
        ...seeded,
        sections: {
          ...seeded.sections,
          chatgpt: chatgptScore,
          overall: overallLocalScore({ ...seeded.sections, chatgpt: chatgptScore }),
        },
      }
    : seeded;
  const plan = localPlan(local, options.input);
  const failure =
    options.failure ??
    (options.mode === "live" && local.sections.overall === 0
      ? "Add SERPAPI_API_KEY to check Google. The ChatGPT bonus needs OPENAI_API_KEY. Leave AUDIT_MODE unset to use the sample."
      : null);
  return {
    id: auditIdFor(options.input),
    createdAt: new Date().toISOString(),
    mode: options.mode,
    dataLabel: options.dataLabel,
    input: options.input,
    queries: options.queries,
    answers: options.answers,
    mentions,
    engines,
    score,
    verdict: localVerdict(local, options.input),
    local,
    fixes: plan.fixes,
    gaps: plan.gaps,
    failure,
    website: options.website,
    listings: options.listings,
    steps: options.steps,
    planSource: options.planSource,
  };
}

function errorNotes(answers: EngineAnswer[]): Partial<Record<EngineId, string>> {
  const notes: Partial<Record<EngineId, string>> = {};
  for (const engine of enabledEngines()) {
    const rows = answers.filter((answer) => answer.engine === engine);
    if (rows.length === 0) {
      notes[engine] =
        engine === "chatgpt"
          ? "Add OPENAI_API_KEY to ask ChatGPT. Leave AUDIT_MODE unset to keep the sample."
          : "No API key is configured for this engine.";
      continue;
    }
    if (rows.every((answer) => answer.error)) {
      notes[engine] = rows[0]?.error ?? "Every query to this engine failed.";
    }
  }
  return notes;
}

async function rewritePlan(
  fixes: Fix[],
  input: AuditInput,
): Promise<{ fixes: Fix[]; source: "heuristic" | "llm" }> {
  if (!shouldRewritePlan() || fixes.length === 0) return { fixes, source: "heuristic" };
  const llm = getLlmConfig();
  if (!llm.ok) return { fixes, source: "heuristic" };
  try {
    const payload = await completeJson({
      config: llm,
      system:
        "You rewrite audit advice. Keep every id. Do not add fixes, prices, or claims that are not in the input. Return JSON only.",
      prompt: JSON.stringify({
        business: input.businessName,
        city: input.city,
        category: input.category,
        fixes: fixes.map((fix) => ({
          id: fix.id,
          title: fix.title,
          why: fix.why,
          action: fix.action,
        })),
        shape: { fixes: [{ id: "existing-id", why: "string", action: "string" }] },
      }),
    });
    return { fixes: applyRewrite(fixes, payload), source: "llm" };
  } catch {
    return { fixes, source: "heuristic" };
  }
}

function applyRewrite(fixes: Fix[], payload: unknown): Fix[] {
  const rows =
    payload && typeof payload === "object" && Array.isArray((payload as { fixes?: unknown }).fixes)
      ? (payload as { fixes: unknown[] }).fixes
      : [];
  const byId = new Map<string, { why: string; action: string }>();
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const item = row as { id?: unknown; why?: unknown; action?: unknown };
    if (typeof item.id !== "string" || typeof item.why !== "string" || typeof item.action !== "string") {
      continue;
    }
    if (item.why.trim().length < 20 || item.action.trim().length < 20) continue;
    if (item.why.length > 600 || item.action.length > 600) continue;
    byId.set(item.id, { why: item.why.trim(), action: item.action.trim() });
  }
  if (byId.size === 0) return fixes;
  return fixes.map((fix) => {
    const next = byId.get(fix.id);
    return next ? { ...fix, why: next.why, action: next.action } : fix;
  });
}
