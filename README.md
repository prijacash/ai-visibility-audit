# AI Visibility Audit

A self-serve audit that tells a local business whether AI assistants recommend it when someone nearby asks who to hire.

The free result is a score, a line for each assistant, the competitors that were named, and the first two fixes. The full report is a paid PDF: every question, short excerpts, website and profile findings, and the rest of the plan. There is no account. The email is only where the PDF goes.

**Demo mode is the default.** With no API keys the site runs on three fictional businesses and a stable stand-in for any other name. Sample results are labeled. Stripe stays in test mode, and without a Stripe key checkout is simulated. The deployed demo does not need a database or a paid API.

## The problem

People are starting to ask ChatGPT, Perplexity, Gemini, Google AI Overviews, and Grok the questions they used to type into Google: “best HVAC in Irvine”, “dentist near Austin”, “who should I call for a plumber in Seattle”.

A local business can rank in the classic blue links and still be missing from those answers. The shops that get named are the ones with a page that answers the question, consistent name/address/phone details, and third-party pages the assistant already trusts. That work is usually called generative engine optimization (GEO).

This app is the shape of a product that checks that gap and writes a fix list. It is also a portfolio project: the agent, the adapters, and the paywall are real code paths, with the paid vendors left behind interfaces so they can be swapped after the APIs are chosen.

## Demo

No keys:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use one of the three fictional businesses, or type any other business. The banner says the result is sample data.

The fictional businesses are:

| Business | Area | What the sample shows |
| --- | --- | --- |
| Harbor & Pine HVAC | Irvine | Named on some assistants, usually behind other shops. No FAQ. Two phone numbers. |
| Lumen Dental Studio | Austin | Rarely named. Thin site. No Google Business match in the sample. |
| Northline Plumbing | Seattle | Named on almost every list. One Google AI Overview miss. |

Checkout without `STRIPE_SECRET_KEY` completes on the server, writes the PDF, and shows an email preview instead of sending mail. With a Stripe **test** key, the paywall opens Stripe Checkout. Card `4242 4242 4242 4242` is Stripe’s test card. Live secret keys (`sk_live_...`) are ignored unless `STRIPE_ALLOW_LIVE_KEYS=true`.

Force a price in the A/B test with `/?variant=a` ($49 by default) or `/?variant=b` ($79). The choice is stored in a cookie for 180 days. Pass `?utm_source=search` (and optional `utm_medium`, `utm_campaign`) to see the source on the [ad test stats](/analytics) page.

## How the agent works

The audit is a fixed pipeline of tools. A model does not decide which tools run. That keeps every audit on the same checks. A model is optional in two places: rewriting the four questions (`QUERY_GENERATOR=llm`) and rewriting the paid fix plan (any planner key, live mode only). If the model call fails, the template questions and the rules plan are used.

```mermaid
flowchart TD
  visitor[Visitor] --> form[Landing form]
  form --> free["POST /api/audits"]
  free --> agent[Audit pipeline]
  agent --> q[generate_queries]
  q --> e[query_engines]
  e --> p[parse_mentions]
  p --> w[audit_website]
  w --> d[fetch_profiles]
  d --> s[score]
  s --> plan[write_fix_plan]
  plan --> result[Free score, competitors, two fixes]
  result --> pay{Checkout}
  pay -->|no Stripe test key| sim[Simulated payment]
  pay -->|sk_test| stripe[Stripe Checkout test mode]
  stripe --> hook[Webhook or success page]
  sim --> full[Full audit]
  hook --> full
  full --> pdf[PDF]
  pdf --> email[Email provider]
  email -->|no Resend key| preview[Server log and on-page preview]
  email -->|Resend| inbox[Customer inbox]
```

1. **generate_queries.** Four local questions from the category and area, such as `best HVAC in Irvine`. Templates are the default because the wording is predictable and free.
2. **query_engines.** One adapter each for ChatGPT (OpenAI or Vercel AI Gateway), Perplexity, Gemini, Google AI Overviews, and Grok. Google AI Overviews have no first-party answer API in this app. That adapter asks SerpApi or Outscraper for overview text. The vendor is not locked in: set `DIRECTORY_PROVIDER` or leave it empty.
3. **parse_mentions.** Numbered and bulleted lines are read for the business, a 1-based position, and the other names. A mention outside a list counts, without a position.
4. **audit_website.** In live mode the server fetches the public page (private hosts are refused) and checks FAQ content, schema.org JSON-LD, name/city/phone consistency, a contact path, and a booking path. PageSpeed Insights runs on the full report and does not change the score. Demo mode does not fetch the site.
5. **fetch_profiles.** Google Business and Yelp through the directory adapter. Missing keys are “not checked”, not a failed listing.
6. **score.** See below.
7. **write_fix_plan.** Ordered fixes from the findings. In live mode the planner model may rewrite the paid narrative and the list. The free result always uses the rules, so the first screen does not wait on a model.

The free page includes a trace of those steps. The paid webhook calls the full run again: it reuses cached answers when this server still has them, adds PageSpeed in live mode, writes the PDF, and emails it.

## Scoring

Each part is computed from the answers that actually came back (`sample` or `live`). Engines with no key, and calls that errored, are left out rather than scored as “not mentioned”.

| Part | Points | Rule |
| --- | --- | --- |
| Mention | 45 | Share of scored answers that name the business. |
| Position | 25 | Average across scored answers. 1st place is 1, 5th place and worse is 0, an unranked mention is 0.45, a miss is 0. |
| Coverage | 20 | Share of scored assistants with at least one mention. |
| Presence | 10 | FAQ (2), schema.org (2), consistent NAP (2), contact (1), booking (1), Google listing (1), Yelp listing (1). Checks that were not run are dropped and the rest are scaled to 10. |

The headline score is the sum, rounded once. If presence could not be measured at all, the other 90 points are scaled to 100. A single first-place mention with every presence check passing is 100. No mentions and no presence is 0.

The number is a reading of this audit. It is not a ranking published by any assistant, and it is not a forecast of revenue.

## Demo mode and live mode

`AUDIT_MODE=auto` (the default) uses live mode only when `OPENAI_API_KEY`, `AI_GATEWAY_API_KEY`, `PERPLEXITY_API_KEY`, `GEMINI_API_KEY`, or `XAI_API_KEY` is set. Otherwise it stays in demo mode.

| | Demo | Live |
| --- | --- | --- |
| Assistant answers | Prepared text for three fictional businesses, or a stable fictional stand-in | The adapters that have keys. Others are “not checked”. |
| Website and directories | Sample findings. The site is not fetched. | Fetch plus PageSpeed on the paid report. Directories only if SerpApi or Outscraper is set. |
| Fix plan | Rules | Rules on the free result. The paid plan can be rewritten by the planner model. |
| Checkout | Simulated, or Stripe test mode if `sk_test_...` is set | Same. Live Stripe keys are ignored by default. |
| Email | Logged, and shown on the report page | Resend when `RESEND_API_KEY` is set. Failures still leave the PDF download. |

Storage is a JSON file in `data/` when that folder is writable, otherwise `/tmp/ai-visibility-audit`, plus a copy in the browser. That is enough for a demo and for one server process. It is not shared across Vercel instances. The Stripe success page and the webhook rebuild a lost audit from the Checkout session metadata, which is why the paid path still works after a cold start when Stripe is configured. Simulated checkout returns the report in the response so the browser can keep it.

## Price test and ad stats

Two prices, default $49 and $79 (`PRICE_A_CENTS`, `PRICE_B_CENTS`). A visitor is assigned A or B once and the cookie is what checkout charges. The assignment, the category, and UTM parameters are stored on the free-audit, checkout, and paid events.

`/analytics` shows free audits, checkouts, paid reports, revenue, and conversion by variant, category, and UTM source. Cost per sale is ad spend divided by paid reports. This app records the denominator and the niche. It does not pull spend from an ad platform.

The page is open in this demo. Put it behind a login before it holds real campaign data.

## Monthly re-audit

Not built. The report has a “save my interest” button that records an event and does not charge anyone. The hook is `lib/billing/subscription.ts`, with the Stripe Billing steps left as TODOs: a subscription price, `invoice.paid` re-running the audit, and a database for the score series.

## Tech stack

- Next.js 16 App Router, React 19, TypeScript
- Tailwind CSS 4
- Zod for the form and the PDF payload
- Stripe Checkout, test mode, for the paywall
- `pdf-lib` for the PDF
- Resend’s HTTP API for email, behind a small provider switch
- No database

## Setup

Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Leave `.env.local` empty for the demo. Set keys only when you want live calls.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `AUDIT_MODE` | No | `auto` (default), `demo`, or `live`. |
| `QUERY_GENERATOR` | No | `template` (default) or `llm`. |
| `AI_MODEL` | No | Planner and ChatGPT model. Default `openai/gpt-5.4-mini`. A leading `openai/` is stripped for direct OpenAI. |
| `AI_GATEWAY_API_KEY` | One planner option | Vercel AI Gateway. Preferred over `OPENAI_API_KEY` when both are set. |
| `OPENAI_API_KEY` | One planner option | Direct OpenAI for the planner and the ChatGPT engine. |
| `PERPLEXITY_API_KEY` | No | Perplexity engine. |
| `PERPLEXITY_MODEL` | No | Default `sonar`. |
| `GEMINI_API_KEY` | No | Gemini engine. |
| `GEMINI_MODEL` | No | Default `gemini-2.5-flash`. |
| `XAI_API_KEY` | No | Grok engine. |
| `XAI_MODEL` | No | Default `grok-3`. |
| `DIRECTORY_PROVIDER` | No | `serpapi` or `outscraper`. If unset, a key for either one is used. |
| `SERPAPI_API_KEY` | No | Google maps, Yelp, and AI Overview text. |
| `OUTSCRAPER_API_KEY` | No | Same role, other vendor. The adapter expects a synchronous JSON body. |
| `PAGESPEED_API_KEY` | No | Optional. PageSpeed Insights also allows a small anonymous quota. |
| `STRIPE_SECRET_KEY` | No | Test secret only (`sk_test_...`). |
| `STRIPE_WEBHOOK_SECRET` | No | `whsec_...` for `POST /api/stripe/webhook`. |
| `STRIPE_ALLOW_LIVE_KEYS` | No | Must be `true` before an `sk_live_` key is accepted. Leave it false. |
| `PRICE_A_CENTS` | No | Variant A. Default `4900`. |
| `PRICE_B_CENTS` | No | Variant B. Default `7900`. |
| `EMAIL_PROVIDER` | No | `resend` or `console`. Console is used when Resend has no key. |
| `RESEND_API_KEY` | No | Sends the PDF. |
| `EMAIL_FROM` | No | Verified sender, required by Resend. |
| `NEXT_PUBLIC_APP_URL` | No | Stripe return URL. `VERCEL_URL` is used when this is empty. |
| `STRIPE_SUBSCRIPTION_PRICE_ID` | No | Reserved for the monthly tracker. Not read yet. |

Confirm model ids against the current provider docs before relying on a live call. The defaults are starting points, not a promise that a given id stays in every catalog.

Local webhook forwarding, when you want to test the signed path:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

The success page also fulfills a paid Checkout session, so a missing webhook does not strand a test payment. The webhook is what finishes the job if the browser never returns.

## Scripts

```bash
npm run dev        # local app
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm run test       # parser, score, fix plan, price split, sample stability
npm run build      # production build
```

## Deploy on Vercel

Import the repository. Framework preset: Next.js. Do not set API keys if you want the zero-cost demo. `npm run build` is the production build. There is no database and no `vercel.json`.

Add keys later in the project environment and redeploy. Routes read environment variables on the request, not at import time, for the mode switch.

Live assistant calls and PageSpeed can take longer than a default hobby function limit. Demo mode returns immediately. If you turn on live mode, raise the function duration or expect some engines to come back as unavailable when they time out (15 seconds per call, run in parallel).

Do not put real customer lists in the JSON store. It is a demo log.

## What’s next

- Pick the directory vendor and the assistant APIs, then tighten each response mapper against a saved fixture from that vendor.
- Replace the JSON file with a database so the free audit, the webhook, and the analytics survive more than one instance.
- Turn on Stripe live keys only after the product copy and the refund policy are real.
- Build the monthly subscription described in `lib/billing/subscription.ts`.
- Require a login for `/analytics` before it is used with real ad traffic.
- Rate-limit at the edge. The in-process limit resets when the instance does.

## Project layout

```
app/page.tsx                     landing form
app/audit/[id]/page.tsx          free score and paywall
app/audit/[id]/report/page.tsx   paid report
app/api/audits/route.ts          free audit
app/api/checkout/route.ts        Stripe test checkout or simulated payment
app/api/stripe/webhook/route.ts  paid fulfillment
app/api/analytics/summary/route.ts
lib/agent/                       queries, parser, score, plan, pipeline
lib/adapters/                    engines, website, directories, planner
lib/demo/                        three fictional businesses and the stand-in
lib/billing/                     Stripe, fulfillment, subscription stub
lib/pdf/render.ts                PDF
lib/email/send.ts                Resend or console preview
tests/audit.test.ts              parser, score, plan, pricing, analytics
```
