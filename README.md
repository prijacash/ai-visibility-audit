# AI Visibility Audit

A self-serve check for local businesses: when someone asks an AI assistant for a service in their city, does it recommend you, or the business down the street?

The free result is an AI Visibility Score, a line for ChatGPT, Perplexity, Gemini, Google AI Overviews, and Grok, and the first two fixes. The paid report adds every prompt, a website audit, Google Business and Yelp, the rest of the fix plan, a PDF, and an email.

**Demo mode is the default.** With no API keys the site runs on three fictional businesses and a generated illustration for any other name. Nothing is fetched from a live engine and nothing is charged. Sample businesses use `.example` websites and `555` phone numbers. They are not real companies.

## Problem

Local discovery is moving from a list of blue links to an answer. A homeowner asks for an HVAC company, a parent asks for a dentist, a person asks for a family lawyer, and the assistant names two or three businesses. If yours is missing, that conversation never becomes a call.

The work of showing up there is generative engine optimization: pages and profiles an assistant can quote, a consistent name, address, and phone, and proof that is easy to cite. This app is the measurement loop for that work. It asks the prompts a customer would ask, reads who got named, and turns the gaps into a short plan.

## Demo

Requirements: Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You do not need `.env.local` for the demo.

1. Choose Harbor & Pine HVAC, Mesa Bright Dental, or Northline Family Law, or type any other business.
2. The free result scores unbranded prompts and shows the first two fixes. A banner says the data is a sample.
3. Checkout is simulated when `STRIPE_SECRET_KEY` is unset. No card is collected. The full report, PDF, and email preview open immediately.
4. Add `?utm_source=meta` (or any source) on the landing page. After an audit, `/insights` groups free audits and purchases by category, price variant, and source.

Harbor & Pine is the weak sample: assistants name other HVAC shops. Mesa Bright Dental is the strong sample. Northline Family Law sits in between. A name that is not one of those three still completes the flow, labeled as a generated illustration rather than a prepared sample.

Price variant A or B ($49 or $79 by default) is chosen once per browser and stored in `localStorage` and a cookie. The customer sees one price. The variant is recorded with the audit.

## Architecture

```mermaid
flowchart TD
  visitor[Visitor] --> form[Landing form]
  form --> audit["POST /api/audit"]
  audit --> agent[Visibility agent]
  agent --> queries[Write local prompts]
  queries --> engines[Query each engine adapter]
  engines --> parse[Parse mentions and competitors]
  parse --> score[Score unbranded prompts]
  score --> free[Free result and top two fixes]
  free --> pay{Checkout}
  pay -->|no Stripe test key| sim[Simulated payment]
  pay -->|sk_test key| stripe[Stripe Checkout]
  sim --> full[Full audit]
  stripe --> hook[Webhook or return URL]
  hook --> full
  full --> site[Website and PageSpeed]
  full --> listings[Google and Yelp adapter]
  full --> plan[Fix plan]
  plan --> pdf[PDF]
  pdf --> email[Resend or preview log]
```

The agent is a fixed sequence, not an open-ended loop. Each external system sits behind a small interface so the vendor can change without rewriting the score or the pages.

| Step | Live behavior | Demo behavior |
| --- | --- | --- |
| Prompts | Templates on the free pass. On the paid pass, a JSON model call when a gateway or OpenAI key exists, otherwise the same templates. | Five templates, including one branded review prompt. |
| Engines | Only adapters whose keys are set. A missing key is "not checked", not a fake answer. | Prepared or generated answers for all five engines. |
| Parse | Shared parser. Numbered lists produce a rank. Prose can count as an unranked mention. | Same parser, so the sample score is computed, not typed in. |
| Website | Fetch public HTML, on-page checks, PageSpeed Insights. | Fixture findings. |
| Listings | SerpApi or Outscraper, chosen by env. | Fixture profiles. |
| Plan | Heuristic list. On the paid pass a model may rewrite the sentences, not the ids. | Heuristic only. |

Google AI Overviews have no first-party API in this app. The adapter reads SerpApi's `ai_overview` field. Outscraper is implemented for listings. Swapping either vendor means a new function that returns the same `EngineAnswer` or `ListingProfile`.

The business name is not added to the engine prompt. Doing that would make the model mention the business because it was asked to.

## How the score works

Branded prompts such as "{business} reviews" are reported and then left out of the score. Ranking for your own name is not local discovery.

Of the remaining answers:

- **Mention rate** (50%): share of answers that name the business.
- **Position quality** (30%): average of the named ranks. 1st is 100, 2nd is 75, 3rd is 55, 4th is 40, 5th or worse is 25. An unranked mention scores 40.
- **Engine coverage** (20%): share of engines that returned an answer and named the business at least once.

A failed call is omitted. It is not treated as "not mentioned". If every call fails, the score is 0 and marked insufficient.

## Demo mode and live mode

`AUDIT_MODE` overrides the switch. When it is unset, the app is in demo mode until at least one engine key is present (`OPENAI_API_KEY`, `PERPLEXITY_API_KEY`, `GEMINI_API_KEY`, `XAI_API_KEY`, or `SERPAPI_KEY` for AI Overviews). A Vercel OIDC token does not turn live mode on, so a keyless deploy stays free.

Live mode never fills a missing engine with sample text. Demo mode never calls an engine, PageSpeed, a listing vendor, Stripe, or an email API.

Checkout follows the same idea. `sk_test_...` opens Stripe Checkout. A missing key, a key that is not a test key, or `sk_live_...` keeps checkout simulated. Live secret keys are rejected in code.

Email uses Resend when `RESEND_API_KEY` and `EMAIL_FROM` are set and `EMAIL_PROVIDER` is not `preview`. Otherwise the message is logged and shown on the report. Resend requests send an idempotency key of the checkout session id.

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `AUDIT_MODE` | No | `demo` or `live`. Default is demo until an engine key exists. |
| `AUDIT_SIGNING_SECRET` | No | Signs simulated-checkout links. Demo uses a public fallback. |
| `NEXT_PUBLIC_APP_URL` | No | Origin for Stripe return URLs. Falls back to the request host. |
| `AI_GATEWAY_API_KEY` | No | Paid-pass prompt writer and plan copy, live mode only. |
| `AI_MODEL` | No | Gateway model id. Default `openai/gpt-5.4-mini`. |
| `OPENAI_API_KEY` | No | ChatGPT adapter, and the plan writer when no gateway key is set. |
| `OPENAI_MODEL` | No | Direct OpenAI model. Default `gpt-4o-mini`. |
| `PERPLEXITY_API_KEY` | No | Perplexity adapter. |
| `PERPLEXITY_MODEL` | No | Default `sonar`. |
| `GEMINI_API_KEY` | No | Gemini adapter. |
| `GEMINI_MODEL` | No | Default `gemini-2.0-flash`. |
| `XAI_API_KEY` | No | Grok adapter. |
| `XAI_MODEL` | No | Default `grok-3-mini`. |
| `SERPAPI_KEY` | No | Google AI Overviews, and Google Maps / Yelp listings when selected. |
| `LISTING_PROVIDER` | No | `serpapi`, `outscraper`, or `demo`. |
| `OUTSCRAPER_API_KEY` | No | Alternate listing adapter. Confirm the request path against current Outscraper docs before relying on it. |
| `PAGESPEED_API_KEY` | No | Higher PageSpeed quota. The call works without a key. |
| `STRIPE_SECRET_KEY` | No | Test secret key only (`sk_test_`). |
| `STRIPE_WEBHOOK_SECRET` | No | Verifies `checkout.session.completed`. |
| `STRIPE_PRICE_ID_A` / `STRIPE_PRICE_ID_B` | No | Hosted Price IDs. Otherwise Checkout uses inline `price_data`. |
| `PRICE_A_CENTS` / `PRICE_B_CENTS` | No | Defaults `4900` and `7900`. |
| `EMAIL_PROVIDER` | No | `resend` or `preview`. |
| `RESEND_API_KEY` | No | Sends the PDF email. |
| `EMAIL_FROM` | No | Required before Resend is used. |
| `AUDIT_DATA_DIR` | No | Where orders and the ad-test log are written. Default `/tmp/ai-visibility-audit`. |

No vendor is locked in. The engine, listing, email, and payment calls are plain HTTP behind one function each.

## Scripts

```bash
npm run dev        # local app
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm run test       # parser, score, plan, fixtures, PDF header
npm run build      # production build
```

The tests do not call external APIs. They run the demo agent, the mention parser, the score weights, the fix order, the HTML and PageSpeed readers, and the SerpApi / Outscraper response mappers.

## Deploy on Vercel

The app is a standard Next.js App Router project. Demo mode needs no environment variables and no database.

1. Import the repository. Framework preset: Next.js.
2. Deploy. The landing page, the three sample audits, simulated checkout, the PDF, and the email preview all work.
3. When you are ready for live data, set the keys you want and redeploy. Leave `AUDIT_MODE` unset, or set it to `live`.
4. Point Stripe's webhook at `/api/webhooks/stripe` and set `STRIPE_WEBHOOK_SECRET`. The success page also confirms the Checkout session, so a missing webhook still delivers the report. Both paths share an idempotency key.

Orders and the ad-test log are stored in process memory and, when the disk allows, under `/tmp`. Serverless instances do not share `/tmp`. That is enough for a demo and for a single Node server. It is not enough for a real customer list. See what is stubbed below.

Website fetches refuse non-public hosts (localhost, link-local, private ranges, and hostnames that resolve to them) before any redirect is followed.

## Ad test log

`/insights` and `GET /api/analytics` summarize this process's events:

- `variant_assigned`
- `free_audit_completed`
- `checkout_started`
- `purchase_completed`

Each conversion row is category, price variant (`a` or `b`), and `utm_source`. Conversion rate is purchases divided by free audits. Cost per sale needs spend, which is not collected yet. The join point is called out in `lib/analytics/summary.ts`.

Events do not store the email address.

## What is stubbed

- **Monthly re-audit.** `lib/billing/subscription.ts` describes a Stripe subscription, a history of scores, and a cron. The report shows the offer with the button disabled. `STRIPE_SUBSCRIPTION_PRICE_ID` is reserved and unused.
- **Durable storage.** Orders, idempotency, and analytics need a database before more than one instance can be trusted. The interface is the small store in `lib/store/orders.ts` and `lib/analytics/log.ts`.
- **Listing vendor choice.** SerpApi and Outscraper both normalize to `ListingProfile`. Outscraper's Yelp path should be checked against their current docs before it is treated as production.
- **Plan copy.** The ordered fixes are deterministic. A model may rewrite wording on the paid live pass and cannot add a fix id the heuristic did not produce.

## Design decisions

**One score, computed in code.** The model does not invent the number. The weights live in `lib/score/visibility.ts` and are printed on the result page.

**Adapters instead of a single SDK.** ChatGPT, Perplexity, Gemini, Grok, and AI Overviews do not share a response shape. Each file posts HTTP and returns text plus citations. The plan writer can use the Vercel AI Gateway or OpenAI, still through one JSON call.

**Free and paid are the same agent at two depths.** The free pass returns the score, per-engine lines, and two fixes. The paid pass adds the website, the listings, the branded prompt, and the rest of the plan. In demo mode both depths are local and instant. The free page still withholds the detail so the paywall is real.

**Keyless by default.** A portfolio deploy should not require a credit card or an API bill. Live mode is a configuration change, not a rewrite.

## Project layout

```
app/page.tsx                     landing and audit form
app/audit/[id]/page.tsx          free score and paywall
app/checkout/[id]/page.tsx       Stripe test checkout or simulated payment
app/report/[id]/page.tsx         full report, PDF, email preview
app/insights/page.tsx            ad-test log for this process
app/api/audit/route.ts           free audit
app/api/webhooks/stripe/route.ts payment confirmation
lib/agent/run.ts                 the six-step agent
lib/engines/                     per-engine adapters
lib/listings/                    SerpApi and Outscraper
lib/parse/mentions.ts            rank and competitor parser
lib/score/visibility.ts          the score
lib/fixes/plan.ts                ordered fixes
lib/website/                     PageSpeed, HTML checks, SSRF guard
lib/demo/                        three fictional businesses
lib/billing/                     prices, Stripe, simulated unlock, subscription stub
```
