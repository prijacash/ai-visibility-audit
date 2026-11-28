import { ENGINES, type EngineId } from "@/lib/types";

export type AppMode = "demo" | "live";
export type CheckoutMode = "stripe" | "simulated";
export type EmailMode = "resend" | "preview";
export type ListingProviderId = "demo" | "serpapi" | "outscraper" | "unconfigured";

function present(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function readEnv(name: string): string | undefined {
  return present(process.env[name]);
}

export type EngineKeySet = {
  openai?: string;
  perplexity?: string;
  gemini?: string;
  xai?: string;
  serpapi?: string;
  outscraper?: string;
  pagespeed?: string;
};

export function engineKeys(): EngineKeySet {
  return {
    openai: readEnv("OPENAI_API_KEY"),
    perplexity: readEnv("PERPLEXITY_API_KEY"),
    gemini: readEnv("GEMINI_API_KEY"),
    xai: readEnv("XAI_API_KEY"),
    serpapi: readEnv("SERPAPI_API_KEY") ?? readEnv("SERPAPI_KEY"),
    outscraper: readEnv("OUTSCRAPER_API_KEY"),
    pagespeed: readEnv("PAGESPEED_API_KEY"),
  };
}

/**
 * Launch default is ChatGPT only. Other adapters stay in the repo and run
 * again when their ids are listed, for example ENABLED_ENGINES=chatgpt,perplexity.
 */
export function enabledEngines(): EngineId[] {
  const raw = readEnv("ENABLED_ENGINES") ?? "chatgpt";
  const wanted = new Set(
    raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
  const ids = ENGINES.filter((id) => wanted.has(id));
  return ids.length > 0 ? ids : ["chatgpt"];
}

export function configuredEngineIds(): EngineId[] {
  const keys = engineKeys();
  const enabled = new Set(enabledEngines());
  const ids: EngineId[] = [];
  if (keys.openai && enabled.has("chatgpt")) ids.push("chatgpt");
  if (keys.perplexity && enabled.has("perplexity")) ids.push("perplexity");
  if (keys.gemini && enabled.has("gemini")) ids.push("gemini");
  if (keys.serpapi && enabled.has("google_aio")) ids.push("google_aio");
  if (keys.xai && enabled.has("grok")) ids.push("grok");
  return ids;
}

/**
 * Demo is the default. Live mode runs when AUDIT_MODE=live, or when
 * AUDIT_MODE is unset and an enabled engine has its key. For the ChatGPT
 * launch that key is OPENAI_API_KEY. A Vercel OIDC token does not flip this on.
 */
export function getMode(): AppMode {
  const forced = readEnv("AUDIT_MODE");
  if (forced === "live") return "live";
  if (forced === "demo") return "demo";
  return Boolean(engineKeys().serpapi) || configuredEngineIds().length > 0 ? "live" : "demo";
}

export type StripeKeyStatus = "missing" | "test" | "refused-live" | "unrecognized";

export function stripeKeyStatus(): StripeKeyStatus {
  const key = readEnv("STRIPE_SECRET_KEY");
  if (!key) return "missing";
  if (key.startsWith("sk_live_")) return "refused-live";
  if (key.startsWith("sk_test_")) return "test";
  return "unrecognized";
}

export function getCheckoutMode(): CheckoutMode {
  return stripeKeyStatus() === "test" ? "stripe" : "simulated";
}

export function assertStripeTestKey(): string {
  const key = readEnv("STRIPE_SECRET_KEY");
  const status = stripeKeyStatus();
  if (status === "test" && key) return key;
  if (status === "refused-live") {
    throw new Error("Live Stripe keys are refused. Use a test key (sk_test_...).");
  }
  if (status === "unrecognized") {
    throw new Error("STRIPE_SECRET_KEY must be a Stripe test key (sk_test_...).");
  }
  throw new Error("STRIPE_SECRET_KEY is not set.");
}

export function getEmailMode(): EmailMode {
  const provider = readEnv("EMAIL_PROVIDER");
  if (provider === "preview") return "preview";
  if (readEnv("RESEND_API_KEY") && readEnv("EMAIL_FROM")) return "resend";
  return "preview";
}

export function getListingProviderId(): ListingProviderId {
  if (getMode() === "demo") return "demo";
  const forced = readEnv("LISTING_PROVIDER");
  const keys = engineKeys();
  if (forced === "serpapi" || (!forced && keys.serpapi)) {
    return keys.serpapi ? "serpapi" : "unconfigured";
  }
  if (forced === "outscraper" || (!forced && keys.outscraper)) {
    return keys.outscraper ? "outscraper" : "unconfigured";
  }
  if (forced === "demo") return "demo";
  return "unconfigured";
}

export type LlmConfig =
  | { ok: true; mode: "gateway" | "openai"; model: string; apiKey: string }
  | { ok: false };

export function getLlmConfig(): LlmConfig {
  const gatewayKey = readEnv("AI_GATEWAY_API_KEY");
  const openaiKey = readEnv("OPENAI_API_KEY");
  const model = readEnv("AI_MODEL") ?? "openai/gpt-5.4-mini";
  if (gatewayKey) return { ok: true, mode: "gateway", model, apiKey: gatewayKey };
  if (openaiKey) {
    return {
      ok: true,
      mode: "openai",
      model: readEnv("OPENAI_MODEL") ?? model.replace(/^openai\//, ""),
      apiKey: openaiKey,
    };
  }
  return { ok: false };
}

/** The plan writer stays off in demo mode so a keyless deploy cannot spend. */
export function shouldRewritePlan(): boolean {
  return getMode() === "live" && getLlmConfig().ok;
}

export function shouldGenerateQueriesWithLlm(): boolean {
  return getMode() === "live" && getLlmConfig().ok;
}

export type PublicStatus = {
  mode: AppMode;
  checkout: CheckoutMode;
  stripeKey: StripeKeyStatus;
  email: EmailMode;
  listingProvider: ListingProviderId;
  llm: boolean;
  engines: EngineId[] | "sample";
};

export function getPublicStatus(): PublicStatus {
  const mode = getMode();
  return {
    mode,
    checkout: getCheckoutMode(),
    stripeKey: stripeKeyStatus(),
    email: getEmailMode(),
    listingProvider: getListingProviderId(),
    llm: shouldRewritePlan(),
    engines: mode === "demo" ? "sample" : configuredEngineIds(),
  };
}
