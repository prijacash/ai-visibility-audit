import { GeoActionList, GapList } from "@/components/geo-brief";
import { ScoreRing } from "@/components/score-ring";
import type { AuditRecord } from "@/lib/types";

function place(position: number | null): string {
  return position == null ? "not in the top results" : `#${position}`;
}

export function SampleHighlights({ record }: { record: AuditRecord }) {
  const local = record.local;
  const first = local.ranks[0];
  const leader = local.reviews.competitors[0];

  return (
    <section id="what-you-get" className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal">What you get</p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="display max-w-xl text-3xl text-navy sm:text-4xl">Sample report (example business)</h2>
        <p className="text-sm text-muted">
          {record.input.businessName} · {record.input.city} · fictional
        </p>
      </div>
      <p className="mt-3 max-w-2xl text-lg leading-7 text-navy">Is ChatGPT sending your customers to your competitors?</p>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        These cards are the prepared local SEO sample, not a live lookup. The paid report uses the same sections, and ChatGPT is the bonus at the end.
      </p>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <article className="flex items-center gap-4 rounded-3xl border border-line bg-white p-5">
          <ScoreRing score={local.sections.overall} />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal">Local SEO score</p>
            <p className="mt-2 text-sm leading-6 text-ink">{record.verdict}</p>
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal">Google rank</p>
          <h3 className="mt-2 font-semibold text-navy">{first?.query}</h3>
          <p className="mt-2 text-sm text-ink">
            Google Search {place(first?.searchPosition ?? null)} · Maps {place(first?.mapsPosition ?? null)}
          </p>
          <p className="mt-2 text-sm text-alert">Ahead of you: {first?.leaders.join(", ")}</p>
        </article>
        <article className="rounded-3xl border border-line bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal">Reviews vs competitors</p>
          <p className="mt-2 text-sm text-ink">
            {local.reviews.business.name}: {local.reviews.business.rating} stars, {local.reviews.business.count} reviews
          </p>
          {leader ? (
            <p className="mt-2 text-sm text-alert">
              {leader.name}: {leader.rating} stars, {leader.count} reviews
            </p>
          ) : null}
        </article>
        <article className="rounded-3xl border border-line bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal">Site speed and listings</p>
          <p className="mt-2 text-sm text-ink">
            Mobile PageSpeed {record.website?.performanceScore ?? "n/a"}. Listing mismatches: {local.nap.filter((row) => !row.consistent).length}.
          </p>
          <p className="mt-2 text-sm text-muted">
            ChatGPT bonus: {record.engines[0]?.status === "mentioned" ? "named on some prompts" : "not named on the main local prompt"}.
          </p>
        </article>
        <article className="rounded-3xl border border-alert/20 bg-white p-5 lg:col-span-2">
          <h3 className="text-lg font-semibold text-alert">What&apos;s missing</h3>
          <div className="mt-4">
            <GapList gaps={record.gaps.slice(0, 4)} />
          </div>
        </article>
        <article className="rounded-3xl border border-teal/30 bg-white p-5 lg:col-span-2">
          <h3 className="text-lg font-semibold text-navy">How to improve</h3>
          <div className="mt-4">
            <GeoActionList actions={record.fixes.slice(0, 4)} />
          </div>
        </article>
      </div>
      <div className="mt-6">
        <a href="#audit-form" className="inline-flex rounded-xl bg-teal px-5 py-3 text-sm font-semibold text-white hover:bg-teal-bright">
          Check my business free
        </a>
      </div>
    </section>
  );
}
