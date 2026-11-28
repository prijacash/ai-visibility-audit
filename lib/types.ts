export const ENGINE_IDS = [
  "chatgpt",
  "perplexity",
  "gemini",
  "google_aio",
  "grok",
] as const;

export type EngineId = (typeof ENGINE_IDS)[number];

export type PriceVariant = "a" | "b";

export type AuditMode = "demo" | "live";

export type AnswerSource = "sample" | "live" | "not_configured" | "error";

export type EngineStatus =
  | "mentioned"
  | "not_mentioned"
  | "not_configured"
  | "unavailable";

export type AuditInput = {
  name: string;
  city: string;
  category: string;
  website: string;
  email: string;
  googleBusinessUrl?: string;
  yelpUrl?: string;
  fixtureId?: string;
  variant: PriceVariant;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
};

export type RawAnswer = {
  engine: EngineId;
  query: string;
  text: string;
  source: AnswerSource;
  note?: string;
};

export type ParsedMention = {
  mentioned: boolean;
  position: number | null;
  competitors: string[];
};

export type ScoredAnswer = RawAnswer & ParsedMention;

export type EngineSummary = {
  engine: EngineId;
  label: string;
  status: EngineStatus;
  mentionCount: number;
  queryCount: number;
  bestPosition: number | null;
  note: string | null;
};

export type CompetitorTally = {
  name: string;
  mentions: number;
};

export type PresenceInput = {
  faq: boolean | null;
  schema: boolean | null;
  nap: boolean | null;
  contact: boolean | null;
  booking: boolean | null;
  google: boolean | null;
  yelp: boolean | null;
};

export type ScoreBreakdown = {
  overall: number;
  mention: number;
  position: number;
  coverage: number;
  presence: number;
  presenceMeasured: boolean;
  mentionRate: number;
  mentions: number;
  answersScored: number;
  enginesMentioned: number;
  enginesScored: number;
};

export type Fix = {
  id: string;
  title: string;
  priority: "high" | "medium" | "low";
  why: string;
  action: string;
};

export type WebsiteAudit = {
  url: string;
  source: "sample" | "live";
  fetched: boolean;
  performance: number | null;
  seo: number | null;
  accessibility: number | null;
  pageSpeedNote: string | null;
  hasFaqContent: boolean | null;
  schemaTypes: string[];
  nap: {
    nameFound: boolean | null;
    cityFound: boolean | null;
    phones: string[];
    consistent: boolean | null;
  };
  hasContact: boolean | null;
  hasBooking: boolean | null;
  notes: string[];
};

export type ProfileSnapshot = {
  provider: string;
  status: "found" | "missing" | "not_configured" | "error";
  name?: string;
  rating?: number;
  reviewCount?: number;
  categories?: string[];
  address?: string;
  phone?: string;
  url?: string;
  notes: string[];
};

export type AgentStep = {
  tool: string;
  summary: string;
  source: string;
  ok: boolean;
};

export type AuditCache = {
  queries: string[];
  answers: RawAnswer[];
  website: WebsiteAudit;
  google: ProfileSnapshot;
  yelp: ProfileSnapshot;
};

export type FreeAudit = {
  id: string;
  createdAt: string;
  mode: AuditMode;
  sample: boolean;
  sampleLabel: string | null;
  business: {
    name: string;
    city: string;
    category: string;
    website: string;
    email: string;
  };
  score: ScoreBreakdown;
  engines: EngineSummary[];
  competitors: CompetitorTally[];
  topFixes: Fix[];
  queries: string[];
  trace: AgentStep[];
  price: { variant: PriceVariant; cents: number };
};

export type FullReport = FreeAudit & {
  answers: ScoredAnswer[];
  website: WebsiteAudit;
  google: ProfileSnapshot;
  yelp: ProfileSnapshot;
  fixes: Fix[];
  narrative: string;
  planSource: "rules" | "llm";
};

export type EmailStatus = "preview" | "sent" | "error";

export type StoredAudit = {
  id: string;
  createdAt: string;
  input: AuditInput;
  cache: AuditCache;
  free: FreeAudit;
  paid: boolean;
  report?: FullReport;
  stripeSessionId?: string;
  emailStatus?: EmailStatus;
  emailDetail?: string;
  emailSubject?: string;
  emailPreview?: string;
};

export type PublicAudit = {
  id: string;
  input: AuditInput;
  free: FreeAudit;
  paid: boolean;
  report: FullReport | null;
  emailStatus: EmailStatus | null;
  emailDetail: string | null;
  emailSubject: string | null;
  emailPreview: string | null;
};

export type AnalyticsEvent = {
  id: string;
  type:
    | "page_view"
    | "variant_assigned"
    | "free_audit_completed"
    | "checkout_started"
    | "paid_conversion"
    | "subscribe_interest";
  at: string;
  variant?: PriceVariant;
  category?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  auditId?: string;
  priceCents?: number;
  mode?: AuditMode;
};

export const ENGINE_LABELS: Record<EngineId, string> = {
  chatgpt: "ChatGPT",
  perplexity: "Perplexity",
  gemini: "Gemini",
  google_aio: "Google AI Overviews",
  grok: "Grok",
};

export class AuditError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuditError";
  }
}
