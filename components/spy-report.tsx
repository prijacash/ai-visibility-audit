import { spyPriceDisplay } from "@/lib/billing/prices";
import type { LocalSeo } from "@/lib/seo/types";
import type { PriceVariant } from "@/lib/types";

export function SpyReport({
  local,
  unlocked,
  variant,
}: {
  local: LocalSeo;
  unlocked: boolean;
  variant: PriceVariant;
}) {
  const price = spyPriceDisplay(variant);
  return (
    <section id="spy-report" className="rounded-3xl border border-line bg-white p-5">
      <p className="text-sm font-semibold uppercase tracking-wide text-teal">Add-on</p>
      <h2 className="mt-1 text-lg font-semibold text-navy">Competitor Spy Report</h2>
      <p className="mt-2 rounded-xl bg-teal-soft px-3 py-2 text-sm text-navy">{local.spy.teaser}</p>
      {unlocked ? (
        <div className="mt-4 grid gap-4">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="py-2 pr-3">They have</th>
                  <th className="py-2">You don&apos;t</th>
                </tr>
              </thead>
              <tbody>
                {local.spy.gaps.map((gap) => (
                  <tr key={gap.theyHave} className="border-t border-line">
                    <td className="py-2 pr-3 text-navy">{gap.theyHave}</td>
                    <td className="py-2 text-alert">{gap.youDont}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="font-semibold text-navy">Steal these moves</h3>
            <ul className="mt-2 grid gap-2">
              {local.spy.moves.map((move) => (
                <li key={move.title} className="rounded-2xl bg-teal-soft px-3 py-2 text-sm">
                  <span className="font-semibold text-navy">{move.title}. </span>
                  {move.detail}
                </li>
              ))}
            </ul>
          </div>
          <ul className="grid gap-3">
            {local.spy.competitors.map((competitor) => (
              <li key={competitor.name} className="rounded-2xl border border-line px-3 py-3 text-sm">
                <p className="font-semibold text-navy">{competitor.name}</p>
                <p className="mt-1 text-muted">
                  Maps #{competitor.mapsRank ?? "—"} · Search #{competitor.searchRank ?? "—"} · {competitor.rating} stars · {competitor.reviewCount} reviews · {competitor.reviewVelocity}
                </p>
                <p className="mt-1 text-muted">
                  Keywords: {competitor.keywords.join(", ")}. Site speed {competitor.performanceScore}. {competitor.servicePages} service pages. Schema {competitor.schema ? "yes" : "no"}. FAQ {competitor.faq ? "yes" : "no"}. Blog {competitor.blog ? "yes" : "no"}. ChatGPT {competitor.chatgpt ? "names them" : "does not name them"}.
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="relative mt-4">
          <ul className="grid gap-2 blur-sm select-none" aria-hidden="true">
            {local.spy.gaps.slice(1).map((gap) => (
              <li key={gap.theyHave} className="rounded-xl bg-sand px-3 py-2 text-sm text-navy">
                {gap.theyHave} / {gap.youDont}
              </li>
            ))}
            <li className="rounded-xl bg-sand px-3 py-2 text-sm text-navy">Review velocity, service pages, schema, and whether ChatGPT names them</li>
          </ul>
          <p className="mt-3 text-sm text-muted">The rest of the side-by-side is locked. Add it for {price}. The price follows the same A/B assignment as the report.</p>
        </div>
      )}
    </section>
  );
}
