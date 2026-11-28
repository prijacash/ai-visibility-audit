import {
  DEFAULT_PRICE_A_CENTS,
  DEFAULT_PRICE_B_CENTS,
  parsePriceCents,
  type PriceTable,
} from "@/lib/pricing";
import type { AuditMode, EngineId } from "@/lib/types";

export type DirectoryProvider = "serpapi" | "outscraper" | "none";

export type AppConfig = {
  mode: AuditMode;
  prices: PriceTable;
  queryGenerator: "template" | "llm";
  plannerKey?: string;
  plannerUrl?: string;
  plannerModel: string;
  openaiKey?: string;
  gatewayKey?: string;
  perplexityKey?: string;
  perplexityModel: string;
  geminiKey?: string;
  geminiModel: string;
  xaiKey?: string;
  xaiModel: string;
  directoryProvider: DirectoryProvider;
  serpApiKey?: string;
  outscraperKey?: string;
  pageSpeedKey?: string;
  stripeKey?: string;
  stripeWebhookSecret?: string;
  stripe: "test" | "off";
  stripeWarning?: string;
  emailProvider: "resend" | "console";
  resendKey?: string;
  emailFrom: string;
};

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function getConfig(): AppConfig {
  const openaiKey = clean(process.env.OPENAI_API_KEY);
  const gatewayKey = clean(process.env.AI_GATEWAY_API_KEY);
  const perplexityKey = clean(process.env.PERPLEXITY_API_KEY);
  const geminiKey = clean(process.env.GEMINI_API_KEY);
  const xaiKey = clean(process.env.XAI_API_KEY);
  const serpApiKey = clean(process.env.SERPAPI_API_KEY);
  const outscraperKey = clean(process.env.OUTSCRAPER_API_KEY);
  const anyEngine = Boolean(openaiKey || gatewayKey || perplexityKey || geminiKey || xaiKey);

  const forced = clean(process.env.AUDIT_MODE);
  let mode: AuditMode = "demo";
  if (forced === "live") mode = "live";
  else if (forced === "demo") mode = "demo";
  else mode = anyEngine ? "live" : "demo";

  const directoryRequest = clean(process.env.DIRECTORY_PROVIDER)?.toLowerCase();
  let directoryProvider: DirectoryProvider = "none";
  if (directoryRequest === "serpapi" && serpApiKey) directoryProvider = "serpapi";
  else if (directoryRequest === "outscraper" && outscraperKey) directoryProvider = "outscraper";
  else if (!directoryRequest && serpApiKey) directoryProvider = "serpapi";
  else if (!directoryRequest && outscraperKey) directoryProvider = "outscraper";

  let stripeKey = clean(process.env.STRIPE_SECRET_KEY);
  let stripe: AppConfig["stripe"] = "off";
  let stripeWarning: string | undefined;
  if (stripeKey?.startsWith("sk_live_") && process.env.STRIPE_ALLOW_LIVE_KEYS !== "true") {
    stripeWarning = "A live Stripe secret was ignored. This app accepts test keys only.";
    stripeKey = undefined;
  } else if (stripeKey?.startsWith("sk_test_")) {
    stripe = "test";
  } else if (stripeKey?.startsWith("sk_live_") && process.env.STRIPE_ALLOW_LIVE_KEYS === "true") {
    stripeWarning = "Live Stripe keys are enabled. Do not use a real card on this demo.";
    stripe = "test";
  } else if (stripeKey) {
    stripeWarning = "STRIPE_SECRET_KEY is set but is not a test secret. Checkout is simulated.";
    stripeKey = undefined;
  }

  const resendKey = clean(process.env.RESEND_API_KEY);
  const emailRequest = clean(process.env.EMAIL_PROVIDER)?.toLowerCase();
  const emailProvider: AppConfig["emailProvider"] =
    emailRequest === "console" || !resendKey ? "console" : "resend";

  const plannerKey = gatewayKey || openaiKey;
  const plannerUrl = gatewayKey
    ? "https://ai-gateway.vercel.sh/v1/chat/completions"
    : openaiKey
      ? "https://api.openai.com/v1/chat/completions"
      : undefined;
  const configuredModel = clean(process.env.AI_MODEL) ?? "openai/gpt-5.4-mini";
  const plannerModel = gatewayKey ? configuredModel : configuredModel.replace(/^openai\//, "");

  return {
    mode,
    prices: {
      a: parsePriceCents(process.env.PRICE_A_CENTS, DEFAULT_PRICE_A_CENTS),
      b: parsePriceCents(process.env.PRICE_B_CENTS, DEFAULT_PRICE_B_CENTS),
    },
    queryGenerator: clean(process.env.QUERY_GENERATOR) === "llm" ? "llm" : "template",
    plannerKey,
    plannerUrl,
    plannerModel,
    openaiKey,
    gatewayKey,
    perplexityKey,
    perplexityModel: clean(process.env.PERPLEXITY_MODEL) ?? "sonar",
    geminiKey,
    geminiModel: clean(process.env.GEMINI_MODEL) ?? "gemini-2.5-flash",
    xaiKey,
    xaiModel: clean(process.env.XAI_MODEL) ?? "grok-3",
    directoryProvider,
    serpApiKey,
    outscraperKey,
    pageSpeedKey: clean(process.env.PAGESPEED_API_KEY),
    stripeKey,
    stripeWebhookSecret: clean(process.env.STRIPE_WEBHOOK_SECRET),
    stripe,
    stripeWarning,
    emailProvider,
    resendKey,
    emailFrom: clean(process.env.EMAIL_FROM) ?? "AI Visibility Audit <reports@example.com>",
  };
}

export function configuredEngines(config: AppConfig): EngineId[] {
  if (config.mode === "demo") {
    return ["chatgpt", "perplexity", "gemini", "google_aio", "grok"];
  }
  const engines: EngineId[] = [];
  if (config.openaiKey || config.gatewayKey) engines.push("chatgpt");
  if (config.perplexityKey) engines.push("perplexity");
  if (config.geminiKey) engines.push("gemini");
  if (config.directoryProvider !== "none") engines.push("google_aio");
  if (config.xaiKey) engines.push("grok");
  return engines;
}

export function appOrigin(request?: Request): string {
  const configured = clean(process.env.NEXT_PUBLIC_APP_URL);
  if (configured) return configured.replace(/\/$/, "");
  const vercel = clean(process.env.VERCEL_URL);
  if (vercel) return `https://${vercel.replace(/\/$/, "")}`;
  if (request) return new URL(request.url).origin;
  return "http://localhost:3000";
}
