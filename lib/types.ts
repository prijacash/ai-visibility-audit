import type { LocalSeo } from "@/lib/seo/types";

export const ENGINES = [
  "chatgpt",
  "perplexity",
  "gemini",
  "google_aio",
  "grok",
] as const;

export type EngineId = (typeof ENGINES)[number];

export const ENGINE_LABELS: Record<EngineId, string> = {
  chatgpt: "ChatGPT",
  perplexity: "Perplexity",
  gemini: "Gemini",
  google_aio: "Google AI Overviews",
  grok: "Grok",
};

export const ENGINE_SHORT: Record<EngineId, string> = {
  chatgpt: "GPT",
  perplexity: "Px",
  gemini: "Ge",
  google_aio: "AIO",
  grok: "Gk",
};

export type PriceVariant = "a" | "b";

export type Utm = {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  term?: string;
};

export type AuditInput = {
  businessName: string;
  city: string;
  category: string;
  websiteUrl: string;
  email: string;
  googleBusinessUrl?: string;
  yelpUrl?: string;
  sampleId?: string;
  address?: string;
  placeId?: string;
};

export type AuditQuery = {
  id: string;
  text: string;
  intent: "best" | "near_me" | "hire" | "emergency" | "reviews";
  branded: boolean;
};

export type EngineAnswer = {
  engine: EngineId;
  queryId: string;
  text: string;
  citations: string[];
  source: "demo" | "live";
  error?: string;
};

export type MentionParse = {
  mentioned: boolean;
  position: number | null;
  excerpt: string | null;
  competitors: { name: string; position: number }[];
};

export type StoredMention = MentionParse & {
  engine: EngineId;
  queryId: string;
  branded: boolean;
};

export type EngineSummary = {
  engine: EngineId;
  label: string;
  status: "mentioned" | "absent" | "unchecked";
  mentionCount: number;
  queryCount: number;
  bestPosition: number | null;
  competitors: string[];
  detail?: string;
};

export type ScoreBreakdown = {
  overall: number;
  mentionRate: number;
  positionQuality: number;
  engineCoverage: number;
  considered: number;
  mentioned: number;
  enginesAnswered: number;
  enginesMentioned: number;
  enginesAttempted: number;
  insufficient: boolean;
  weights: {
    mentionRate: number;
    positionQuality: number;
    engineCoverage: number;
  };
};

export type Fix = {
  id: string;
  title: string;
  impact: "high" | "medium" | "low";
  effort: "low" | "medium" | "high";
  why: string;
  action: string;
  engines: EngineId[];
};

export type Gap = {
  id: string;
  title: string;
  detail: string;
};

export type WebsiteCheckId =
  | "faq"
  | "schema_local"
  | "schema_faq"
  | "nap"
  | "contact"
  | "booking"
  | "title"
  | "meta_description"
  | "h1"
  | "service_city"
  | "service_pages"
  | "https"
  | "custom_domain"
  | "viewport";

export type WebsiteCheck = {
  id: WebsiteCheckId;
  label: string;
  passed: boolean;
  detail: string;
};

export type WebsiteAudit = {
  source: "demo" | "live";
  url: string;
  performanceScore: number | null;
  seoScore: number | null;
  checks: WebsiteCheck[];
};

export type ListingProfile = {
  platform: "google" | "yelp";
  source: "demo" | "serpapi" | "outscraper" | "unavailable";
  found: boolean;
  name?: string;
  rating?: number;
  reviewCount?: number;
  url?: string;
  phone?: string;
  address?: string;
  note: string;
};

export type AgentStep = {
  id: "queries" | "engines" | "parse" | "website" | "listings" | "score";
  title: string;
  detail: string;
  source: string;
};

export type DataLabel = "prepared-sample" | "generated-sample" | "live";

export type AuditRecord = {
  id: string;
  createdAt: string;
  mode: "demo" | "live";
  dataLabel: DataLabel;
  input: AuditInput;
  queries: AuditQuery[];
  answers: EngineAnswer[];
  mentions: StoredMention[];
  engines: EngineSummary[];
  score: ScoreBreakdown;
  verdict: string;
  local: LocalSeo;
  fixes: Fix[];
  gaps: Gap[];
  failure: string | null;
  website: WebsiteAudit | null;
  listings: ListingProfile[];
  steps: AgentStep[];
  planSource: "heuristic" | "llm";
};

export type MainRank = {
  query: string;
  searchPosition: number | null;
  mapsPosition: number | null;
  leaders: string[];
};

export type FreeAudit = {
  id: string;
  createdAt: string;
  mode: "demo" | "live";
  dataLabel: DataLabel;
  input: AuditInput;
  verdict: string;
  steps: AgentStep[];
  failure: string | null;
  localScore: number;
  mainRank: MainRank | null;
  problemTitles: string[];
  locked: {
    fixCount: number;
    queryCount: number;
    websiteIssueCount: number | null;
    listingsIncluded: boolean;
  };
};

export type AnalyticsEventName =
  | "variant_assigned"
  | "free_audit_completed"
  | "checkout_started"
  | "purchase_completed"
  | "spy_purchased";

export type AnalyticsEvent = {
  id: string;
  at: string;
  name: AnalyticsEventName;
  variant: PriceVariant | null;
  category: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  auditId?: string;
};

export type AnalyticsRow = {
  category: string;
  variant: string;
  utmSource: string;
  freeAudits: number;
  purchases: number;
  spyPurchases: number;
  conversionRate: number | null;
};

export type AnalyticsSummary = {
  totals: {
    variantAssigned: number;
    freeAudits: number;
    checkouts: number;
    purchases: number;
    spyPurchases: number;
  };
  rows: AnalyticsRow[];
};

export type EmailPreview = {
  to: string;
  from: string;
  subject: string;
  text: string;
  html: string;
};
