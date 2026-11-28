import { GeoActionList, GapList } from "@/components/geo-brief";
import { ScoreRing } from "@/components/score-ring";
import type { AuditRecord } from "@/lib/types";

export function SampleHighlights({ record }: { record: AuditRecord }) {
  const prompt = record.queries.find((query) => query.id === "best") ?? record.queries.find((query) => !query.branded);
  const mention = record.mentions.find((item) => item.queryId === prompt?.id && item.engine === "chatgpt");
  const answer = record.answers.find((item) => item.queryId === prompt?.id && item.engine === "chatgpt");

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
        These cards are the prepared ChatGPT sample, not a live lookup. Your free check uses your business name. The paid report uses the same sections: the score, the answer, what is missing, and how to improve your GEO.
      </p>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <article className="flex items-center gap-4 rounded-3xl border border-line bg-white p-5">
          <ScoreRing score={record.score.overall} />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal">ChatGPT visibility</p>
            <p className="mt-2 text-sm leading-6 text-ink">{record.verdict}</p>
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal">ChatGPT answer</p>
          <h3 className="mt-2 font-semibold text-navy">{prompt?.text}</h3>
          <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-6 text-ink">{answer?.text}</pre>
          {mention && !mention.mentioned ? (
            <p className="mt-3 rounded-xl bg-alert-bg px-3 py-2 text-sm font-medium text-alert">
              {record.input.businessName} is not in this answer.
              {mention.competitors.length > 0 ? ` ChatGPT names ${mention.competitors.map((item) => item.name).join(", ")} instead.` : ""}
            </p>
          ) : null}
          {answer && answer.citations.length > 0 ? (
            <p className="mt-3 text-xs leading-5 text-muted">Sample citations: {answer.citations.join(" · ")}</p>
          ) : null}
        </article>
        <article className="rounded-3xl border border-alert/20 bg-white p-5">
          <h3 className="text-lg font-semibold text-alert">What&apos;s missing</h3>
          <p className="mt-1 text-sm text-muted">Gaps that keep this example out of ChatGPT&apos;s answers.</p>
          <div className="mt-4">
            <GapList gaps={record.gaps} />
          </div>
        </article>
        <article className="rounded-3xl border border-teal/30 bg-white p-5">
          <h3 className="text-lg font-semibold text-navy">How to improve your GEO</h3>
          <p className="mt-1 text-sm text-muted">Prioritized steps from the same findings. Teal means do this next.</p>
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
