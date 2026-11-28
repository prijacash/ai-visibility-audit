"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ScoreRing } from "@/components/score-ring";
import { saveAudit } from "@/components/storage";
import { formatPrice } from "@/lib/pricing";
import { ENGINE_LABELS, type EngineSummary, type FullReport, type PublicAudit } from "@/lib/types";

export function FreeResult({ audit, serverMiss }: { audit: PublicAudit; serverMiss?: boolean }) {
  const { free } = audit;
  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
      {free.sample && free.sampleLabel ? <SampleNote text={free.sampleLabel} /> : null}
      {serverMiss ? (
        <p className="rounded-xl bg-amber px-4 py-3 text-sm">
          Showing the copy saved in this browser. This server instance does not have the audit file.
        </p>
      ) : null}
      <header className="card grid gap-6 p-6 sm:grid-cols-[auto_1fr] sm:items-center">
        <ScoreRing score={free.score.overall} />
        <div>
          <p className="text-sm uppercase tracking-wide text-muted">AI visibility score</p>
          <h1 className="display mt-1 text-4xl text-teal-deep">{free.business.name}</h1>
          <p className="mt-2 text-muted">
            {free.business.category} · {free.business.city}
          </p>
          <p className="mt-3 max-w-2xl">
            Named in {free.score.mentions} of {free.score.answersScored} answers, on {free.score.enginesMentioned} of{" "}
            {free.score.enginesScored} assistants.
          </p>
        </div>
      </header>
      <section>
        <h2 className="display text-2xl">What each assistant did</h2>
        <ul className="mt-4 grid gap-3">
          {free.engines.map((engine) => (
            <EngineRow key={engine.engine} engine={engine} />
          ))}
        </ul>
      </section>
      <section className="card p-5">
        <h2 className="display text-2xl">Who showed up instead</h2>
        {free.competitors.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No competing names were extracted from the answers.</p>
        ) : (
          <CompetitorList competitors={free.competitors} />
        )}
      </section>
      <section>
        <h2 className="display text-2xl">First two fixes</h2>
        <ol className="mt-4 grid gap-3">
          {free.topFixes.map((fix, index) => (
            <li key={fix.id} className="card p-5">
              <p className="text-xs uppercase tracking-wide text-orange-deep">
                {index + 1} · {fix.priority}
              </p>
              <h3 className="mt-1 text-lg font-semibold">{fix.title}</h3>
              <p className="mt-2 text-sm">{fix.why}</p>
              <p className="mt-2 text-sm text-muted">{fix.action}</p>
            </li>
          ))}
        </ol>
      </section>
      <Paywall audit={audit} />
      <Trace steps={free.trace} />
    </div>
  );
}

export function ReportView({ audit }: { audit: PublicAudit }) {
  const report = audit.report;
  if (!report) return null;
  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
      {report.sample && report.sampleLabel ? <SampleNote text={report.sampleLabel} /> : null}
      <header className="card grid gap-6 p-6 sm:grid-cols-[auto_1fr] sm:items-center">
        <ScoreRing score={report.score.overall} />
        <div>
          <p className="text-sm uppercase tracking-wide text-muted">Full report</p>
          <h1 className="display mt-1 text-4xl text-teal-deep">{report.business.name}</h1>
          <p className="mt-2 max-w-2xl">{report.narrative}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <PdfButton report={report} />
            <Link href={`/audit/${audit.id}`} className="rounded-full border border-line px-4 py-2 text-sm">
              Back to the free score
            </Link>
          </div>
        </div>
      </header>
      <EmailPanel audit={audit} />
      <section>
        <h2 className="display text-2xl">Assistants</h2>
        <ul className="mt-4 grid gap-3">
          {report.engines.map((engine) => (
            <EngineRow key={engine.engine} engine={engine} />
          ))}
        </ul>
      </section>
      <section className="grid gap-4">
        <h2 className="display text-2xl">Questions and excerpts</h2>
        {report.queries.map((query) => (
          <article key={query} className="card p-5">
            <h3 className="font-semibold">{query}</h3>
            <ul className="mt-3 grid gap-3">
              {report.answers
                .filter((answer) => answer.query === query)
                .map((answer) => (
                  <li key={`${answer.engine}-${query}`} className="border-t border-line pt-3 text-sm">
                    <p className="font-medium">
                      {ENGINE_LABELS[answer.engine]} · {mentionLabel(answer.mentioned, answer.position)}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-muted">{answer.text || answer.note || "No text."}</p>
                  </li>
                ))}
            </ul>
          </article>
        ))}
      </section>
      <section className="card p-5">
        <h2 className="display text-2xl">Competitors</h2>
        <CompetitorList competitors={report.competitors} />
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <article className="card p-5">
          <h2 className="display text-2xl">Website</h2>
          <p className="mt-2 break-all text-sm">{report.website.url}</p>
          <dl className="mt-4 grid gap-2 text-sm">
            <Fact term="FAQ content" value={yesNo(report.website.hasFaqContent)} />
            <Fact term="Schema" value={report.website.schemaTypes.join(", ") || "none"} />
            <Fact term="NAP consistent" value={yesNo(report.website.nap.consistent)} />
            <Fact term="Phones" value={report.website.nap.phones.join(", ") || "none"} />
            <Fact term="Contact path" value={yesNo(report.website.hasContact)} />
            <Fact term="Booking path" value={yesNo(report.website.hasBooking)} />
            <Fact
              term="PageSpeed mobile"
              value={
                report.website.performance == null
                  ? (report.website.pageSpeedNote ?? "not checked")
                  : `Performance ${report.website.performance}, SEO ${report.website.seo ?? "n/a"}, accessibility ${report.website.accessibility ?? "n/a"}`
              }
            />
          </dl>
          <ul className="mt-4 grid gap-2 text-sm text-muted">
            {report.website.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </article>
        <article className="card p-5">
          <h2 className="display text-2xl">Google and Yelp</h2>
          <Profile title="Google Business" profile={report.google} />
          <Profile title="Yelp" profile={report.yelp} />
        </article>
      </section>
      <section>
        <h2 className="display text-2xl">Fix plan</h2>
        <p className="mt-1 text-sm text-muted">
          {report.planSource === "llm" ? "Written by the planner model from these findings." : "Written by the rules engine from these findings."}
        </p>
        <ol className="mt-4 grid gap-3">
          {report.fixes.map((fix, index) => (
            <li key={`${fix.id}-${index}`} className="card p-5">
              <p className="text-xs uppercase tracking-wide text-orange-deep">
                {index + 1} · {fix.priority}
              </p>
              <h3 className="mt-1 text-lg font-semibold">{fix.title}</h3>
              <p className="mt-2 text-sm">{fix.why}</p>
              <p className="mt-2 text-sm text-muted">{fix.action}</p>
            </li>
          ))}
        </ol>
      </section>
      <SubscriptionCard audit={audit} />
      <Trace steps={report.trace} />
    </div>
  );
}

function Paywall({ audit }: { audit: PublicAudit }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const price = formatPrice(audit.free.price.cents);
  return (
    <section className="card p-6">
      <h2 className="display text-3xl text-teal-deep">Full report · {price}</h2>
      <p className="mt-2 max-w-2xl text-sm">
        The PDF goes to {audit.free.business.email}. It includes every question, the answer excerpts, the website
        and profile findings, and the rest of the fix plan.
      </p>
      <ul className="mt-4 grid gap-2 text-sm text-muted">
        <li>Locked · Answer excerpts for each assistant</li>
        <li>Locked · Website checks: FAQ, schema, NAP, contact, booking, PageSpeed</li>
        <li>Locked · Google Business and Yelp snapshot</li>
        <li>Locked · The remaining fixes and the emailed PDF</li>
      </ul>
      <button
        type="button"
        disabled={pending}
        className="mt-5 rounded-full bg-orange px-5 py-3 text-sm font-semibold text-cream disabled:opacity-60"
        onClick={() => {
          setPending(true);
          setError(null);
          void fetch("/api/checkout", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ auditId: audit.id, input: audit.input }),
          })
            .then(async (response) => {
              const data = (await response.json()) as { url?: string; audit?: PublicAudit; error?: string };
              if (!response.ok) throw new Error(data.error ?? "Checkout failed.");
              if (data.url) {
                window.location.assign(data.url);
                return;
              }
              if (data.audit) {
                saveAudit(data.audit);
                router.push(`/audit/${audit.id}/report`);
              }
            })
            .catch((reason: unknown) => {
              setError(reason instanceof Error ? reason.message : "Checkout failed.");
              setPending(false);
            });
        }}
      >
        {pending ? "Opening checkout…" : `Email me the full report · ${price}`}
      </button>
      {error ? <p className="mt-3 text-sm text-orange-deep">{error}</p> : null}
      <p className="mt-3 text-xs text-muted">
        With a Stripe test key, this opens Stripe Checkout in test mode. Without one, checkout is simulated and the
        report is generated on this server. Use card 4242 4242 4242 4242 in test mode.
      </p>
    </section>
  );
}

function EngineRow({ engine }: { engine: EngineSummary }) {
  const tone =
    engine.status === "mentioned"
      ? "text-teal"
      : engine.status === "not_mentioned"
        ? "text-orange-deep"
        : "text-muted";
  return (
    <li className="card grid gap-1 px-4 py-3 sm:grid-cols-[12rem_1fr] sm:items-center">
      <p className="font-semibold">{engine.label}</p>
      <p className={`text-sm ${tone}`}>
        {engine.status === "mentioned"
          ? `Mentioned in ${engine.mentionCount} of ${engine.queryCount}${engine.bestPosition ? ` · best position #${engine.bestPosition}` : ""}`
          : engine.status === "not_mentioned"
            ? "Not mentioned"
            : engine.status === "not_configured"
              ? "Not checked — no API key"
              : `Unavailable${engine.note ? ` — ${engine.note}` : ""}`}
      </p>
    </li>
  );
}

function CompetitorList({ competitors }: { competitors: { name: string; mentions: number }[] }) {
  const max = Math.max(...competitors.map((item) => item.mentions), 1);
  return (
    <ul className="mt-4 grid gap-3">
      {competitors.map((competitor) => (
        <li key={competitor.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span>{competitor.name}</span>
            <span className="text-muted">{competitor.mentions} answers</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-line">
            <div className="h-2 rounded-full bg-teal" style={{ width: `${(competitor.mentions / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function SampleNote({ text }: { text: string }) {
  return <p className="rounded-xl bg-amber px-4 py-3 text-sm">{text}</p>;
}

function Trace({ steps }: { steps: { tool: string; summary: string; source: string; ok: boolean }[] }) {
  return (
    <details className="card p-5 text-sm">
      <summary className="cursor-pointer font-medium">How this audit was produced ({steps.length} steps)</summary>
      <ol className="mt-3 grid gap-2">
        {steps.map((step, index) => (
          <li key={`${step.tool}-${index}`}>
            <span className="font-medium">{step.tool}</span>
            <span className="text-muted"> · {step.source}</span>
            <p className="text-muted">{step.summary}</p>
          </li>
        ))}
      </ol>
    </details>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-2">
      <dt className="text-muted">{term}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Profile({ title, profile }: { title: string; profile: FullReport["google"] }) {
  return (
    <div className="mt-4 border-t border-line pt-3 text-sm">
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 capitalize">{profile.status.replaceAll("_", " ")}</p>
      {profile.status === "found" ? (
        <p className="mt-1 text-muted">
          {[profile.name, profile.rating != null ? `${profile.rating} stars` : null, profile.reviewCount != null ? `${profile.reviewCount} reviews` : null, profile.address, profile.phone]
            .filter(Boolean)
            .join(" · ")}
        </p>
      ) : null}
      <ul className="mt-2 grid gap-1 text-muted">
        {profile.notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  );
}

function EmailPanel({ audit }: { audit: PublicAudit }) {
  if (!audit.emailSubject && !audit.emailPreview) return null;
  return (
    <section className="card p-5">
      <h2 className="display text-2xl">Email</h2>
      <p className="mt-2 text-sm">
        {audit.emailStatus === "sent"
          ? "Sent."
          : audit.emailStatus === "preview"
            ? "Preview only. Nothing was sent."
            : "The report is ready. The email did not send."}{" "}
        {audit.emailDetail}
      </p>
      {audit.emailSubject ? <p className="mt-3 text-sm font-medium">{audit.emailSubject}</p> : null}
      {audit.emailPreview ? (
        <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-paper p-3 text-sm text-muted">{audit.emailPreview}</pre>
      ) : null}
    </section>
  );
}

function SubscriptionCard({ audit }: { audit: PublicAudit }) {
  const [message, setMessage] = useState<string | null>(null);
  return (
    <section className="card p-5">
      <h2 className="display text-2xl">Monthly tracker</h2>
      <p className="mt-2 text-sm text-muted">
        A subscription would re-run this audit each month and email the score change. That billing path is not built.
        Saving interest does not charge a card.
      </p>
      <button
        type="button"
        className="mt-4 rounded-full border border-teal px-4 py-2 text-sm font-semibold text-teal"
        onClick={() => {
          void fetch("/api/subscribe", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              auditId: audit.id,
              category: audit.input.category,
              variant: audit.input.variant,
            }),
          })
            .then((response) => response.json())
            .then((data: { message?: string }) => setMessage(data.message ?? "Saved."))
            .catch(() => setMessage("Could not save that."));
        }}
      >
        Save my interest
      </button>
      {message ? <p className="mt-3 text-sm">{message}</p> : null}
    </section>
  );
}

function PdfButton({ report }: { report: FullReport }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        className="rounded-full bg-teal px-4 py-2 text-sm font-semibold text-cream"
        onClick={() => {
          setError(null);
          void fetch("/api/pdf", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ report }),
          })
            .then(async (response) => {
              if (!response.ok) throw new Error("The PDF could not be built.");
              const blob = await response.blob();
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = "ai-visibility-audit.pdf";
              link.click();
              URL.revokeObjectURL(url);
            })
            .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "PDF failed."));
        }}
      >
        Download PDF
      </button>
      {error ? <p className="mt-2 text-sm text-orange-deep">{error}</p> : null}
    </div>
  );
}

function yesNo(value: boolean | null): string {
  if (value == null) return "not checked";
  return value ? "yes" : "no";
}

function mentionLabel(mentioned: boolean, position: number | null): string {
  if (!mentioned) return "not named";
  return position ? `named at #${position}` : "named, unranked";
}
