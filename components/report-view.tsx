import { DownloadPdf } from "@/components/download-pdf";
import { EngineList } from "@/components/engine-list";
import { GapList, GeoActionList } from "@/components/geo-brief";
import { ScoreRing } from "@/components/score-ring";
import { SpyReport } from "@/components/spy-report";
import { getSubscriptionStub } from "@/lib/billing/subscription";
import { dataLabelCopy } from "@/lib/present";
import { ENGINE_LABELS, type AuditRecord, type EmailPreview } from "@/lib/types";

export function ReportView({
  record,
  email,
  emailMode,
  token,
  sessionId,
  spyUnlocked = false,
  spyVariant = "a",
}: {
  record: AuditRecord;
  email: EmailPreview | null;
  emailMode: "resend" | "preview";
  token?: string;
  sessionId?: string;
  spyUnlocked?: boolean;
  spyVariant?: "a" | "b";
}) {
  const banner = dataLabelCopy(record);
  const subscription = getSubscriptionStub();
  const branded = record.queries.filter((query) => query.branded);
  const local = record.queries.filter((query) => !query.branded);

  return (
    <article className="mx-auto grid max-w-3xl gap-8 px-4 py-8 sm:py-12">
      {banner ? (
        <p className="rounded-2xl border border-teal/30 bg-teal-soft px-4 py-3 text-sm leading-6 text-navy">{banner}</p>
      ) : null}
      <header className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <ScoreRing score={record.local.sections.overall} />
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal">Local SEO report</p>
          <h1 className="display mt-1 text-4xl text-navy">{record.input.businessName}</h1>
          <p className="mt-1 text-sm text-muted">
            {record.input.category} · {record.input.city}
          </p>
          <p className="mt-3 text-lg leading-7">{record.verdict}</p>
          <div className="mt-4">
            <DownloadPdf id={record.id} input={record.input} token={token} sessionId={sessionId} />
          </div>
        </div>
      </header>

      <section>
        <h2 className="text-lg font-semibold text-navy">Google rank</h2>
        <ul className="mt-3 grid gap-2">
          {record.local.ranks.map((row) => (
            <li key={row.query} className="rounded-2xl border border-line bg-white px-4 py-3 text-sm">
              <p className="font-medium text-navy">{row.query}</p>
              <p className="mt-1 text-muted">
                Search {row.searchPosition == null ? "not in the top results" : `#${row.searchPosition}`} · Maps {row.mapsPosition == null ? "not in the pack" : `#${row.mapsPosition}`}
              </p>
              {row.leaders.length > 0 ? <p className="mt-1 text-alert">Ahead: {row.leaders.join(", ")}</p> : null}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-navy">Reviews</h2>
        <p className="mt-2 text-sm text-ink">
          {record.local.reviews.business.name}: {record.local.reviews.business.rating} stars, {record.local.reviews.business.count} reviews
        </p>
        <ul className="mt-2 grid gap-1 text-sm text-alert">
          {record.local.reviews.competitors.map((row) => (
            <li key={row.name}>{row.name}: {row.rating} stars, {row.count} reviews</li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-navy">Listings</h2>
        <ul className="mt-3 grid gap-2">
          {record.local.nap.map((row) => (
            <li key={row.field} className="rounded-2xl border border-line bg-white px-4 py-3 text-sm">
              <span className={row.consistent ? "font-semibold text-teal" : "font-semibold text-alert"}>{row.consistent ? "Match" : "Mismatch"}</span>
              <span className="text-navy"> · {row.field}</span>
              <p className="mt-1 text-muted">Site {row.website} · Google {row.google} · Yelp {row.yelp}</p>
            </li>
          ))}
        </ul>
      </section>
        <SpyReport local={record.local} unlocked={spyUnlocked} variant={spyVariant} />
      <section>
        <h2 className="text-lg font-semibold text-navy">Bonus: what ChatGPT says</h2>
        <div className="mt-3">
          <EngineList engines={record.engines} />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-alert">What&apos;s missing</h2>
        <p className="mt-1 text-sm text-muted">Gaps drawn from the ChatGPT answers, the website, and the public profiles.</p>
        <div className="mt-3">
          <GapList gaps={record.gaps} />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-navy">How to improve</h2>
        <p className="mt-1 text-sm text-muted">
          {record.planSource === "llm" ? "Copy revised by the configured language model." : "Ordered from the findings above."}
        </p>
        <div className="mt-3">
          <GeoActionList actions={record.fixes} />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-navy">Prompts</h2>
        <div className="mt-3 grid gap-3">
          {local.map((query) => (
            <QueryBlock key={query.id} record={record} queryId={query.id} label={query.text} />
          ))}
        </div>
      </section>

      {branded.length > 0 ? (
        <section>
          <h2 className="text-lg font-semibold text-navy">Brand check</h2>
          <p className="mt-1 text-sm text-muted">
            Prompts that already name the business are shown here and are not part of the score.
          </p>
          <div className="mt-3 grid gap-3">
            {branded.map((query) => (
              <QueryBlock key={query.id} record={record} queryId={query.id} label={query.text} />
            ))}
          </div>
        </section>
      ) : null}

      {record.website ? (
        <section>
          <h2 className="text-lg font-semibold text-navy">Website</h2>
          <p className="mt-1 text-sm text-muted">{record.website.url}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Metric label="Mobile performance" value={record.website.performanceScore} />
            <Metric label="SEO score" value={record.website.seoScore} />
          </div>
          <ul className="mt-3 grid gap-2">
            {record.website.checks.map((check) => (
              <li key={check.id} className="rounded-2xl border border-line bg-white px-4 py-3 text-sm">
                <span className={check.passed ? "font-semibold text-teal" : "font-semibold text-alert"}>
                  {check.passed ? "Pass" : "Fail"}
                </span>
                <span className="text-navy"> · {check.label}</span>
                <p className="mt-1 text-muted">{check.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {record.listings.length > 0 ? (
        <section>
          <h2 className="text-lg font-semibold text-navy">Google Business and Yelp</h2>
          <ul className="mt-3 grid gap-3">
            {record.listings.map((listing) => (
              <li key={listing.platform} className="rounded-2xl border border-line bg-white px-4 py-3 text-sm">
                <h3 className="font-semibold text-navy">
                  {listing.platform === "google" ? "Google Business" : "Yelp"}
                  {listing.found ? "" : " · not found"}
                </h3>
                {listing.found ? (
                  <p className="mt-1 text-ink">
                    {listing.name}
                    {listing.rating != null ? ` · ${listing.rating} stars` : ""}
                    {listing.reviewCount != null ? ` · ${listing.reviewCount} reviews` : ""}
                  </p>
                ) : null}
                <p className="mt-1 text-muted">{listing.note}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="text-lg font-semibold text-navy">How the agent ran</h2>
        <ol className="mt-3 grid gap-2">
          {record.steps.map((step, index) => (
            <li key={step.id} className="rounded-2xl border border-line bg-white px-4 py-3 text-sm">
              <p className="font-semibold text-navy">
                {index + 1}. {step.title}
              </p>
              <p className="mt-1 text-muted">{step.detail}</p>
              <p className="mt-1 text-xs uppercase tracking-wide text-teal">{step.source}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl border border-dashed border-line bg-white px-5 py-5">
        <h2 className="text-lg font-semibold text-navy">Monthly tracking</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{subscription.pitch}</p>
        <p className="mt-3 text-sm text-navy">Not available yet. The subscription hooks are stubbed in the codebase.</p>
        <button type="button" disabled className="mt-4 cursor-not-allowed rounded-xl bg-sand px-4 py-2 text-sm font-semibold text-muted">
          Monthly tracking is not available yet
        </button>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-navy">Email</h2>
        {emailMode === "preview" && email ? (
          <>
            <p className="mt-1 text-sm leading-6 text-muted">
              Demo mode does not send mail. This is the message that would go to {email.to}. The same preview is written to the server log when checkout completes.
            </p>
            <p className="mt-3 text-sm font-medium text-navy">{email.subject}</p>
            <iframe title="Email preview" sandbox="" srcDoc={email.html} className="mt-3 h-96 w-full rounded-2xl border border-line bg-white" />
          </>
        ) : (
          <p className="mt-1 text-sm leading-6 text-muted">
            A copy is sent to {record.input.email} through the configured email provider when checkout is confirmed.
          </p>
        )}
      </section>
    </article>
  );
}

function QueryBlock({ record, queryId, label }: { record: AuditRecord; queryId: string; label: string }) {
  const rows = record.mentions.filter((mention) => mention.queryId === queryId);
  return (
    <div className="rounded-2xl border border-line bg-white px-4 py-3">
      <h3 className="font-medium text-navy">{label}</h3>
      <ul className="mt-2 grid gap-2">
        {rows.map((mention) => (
          <li key={mention.engine} className="text-sm text-muted">
            <span className="font-medium text-ink">{ENGINE_LABELS[mention.engine]}: </span>
            {mention.mentioned ? (mention.position ? `named at #${mention.position}` : "named, unranked") : "not named"}
            {mention.excerpt ? <span className="block text-muted">“{mention.excerpt}”</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="rounded-2xl border border-line bg-white px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-navy">{value == null ? "n/a" : value}</p>
    </div>
  );
}
