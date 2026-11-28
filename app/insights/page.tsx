import { analyticsSummary } from "@/lib/analytics/log";

export const metadata = {
  title: "Ad test log",
};

export default function InsightsPage() {
  const summary = analyticsSummary();
  const empty = summary.totals.freeAudits === 0 && summary.totals.purchases === 0;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal">This deployment</p>
      <h1 className="display mt-2 text-4xl text-navy">Ad test log</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Price variant, business category, and utm_source are stored with each free audit and paid conversion so cost per sale can be compared by niche once ad spend is joined in. This view reads the log on this server process. A serverless deploy does not share that log across instances.
      </p>
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Variants assigned", summary.totals.variantAssigned],
          ["Free audits", summary.totals.freeAudits],
          ["Checkouts started", summary.totals.checkouts],
          ["Purchases", summary.totals.purchases],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-line bg-white px-4 py-3">
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold text-navy">{value}</dd>
          </div>
        ))}
      </dl>
      {empty ? (
        <p className="mt-8 rounded-2xl border border-dashed border-line bg-white px-4 py-6 text-sm text-muted">
          No audits yet. Run a sample from the home page and finish test checkout. The row will show the category, the price variant, and the utm_source.
        </p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Price</th>
                <th className="px-4 py-3 font-semibold">Source</th>
                <th className="px-4 py-3 font-semibold">Free audits</th>
                <th className="px-4 py-3 font-semibold">Purchases</th>
                <th className="px-4 py-3 font-semibold">Conversion</th>
              </tr>
            </thead>
            <tbody>
              {summary.rows.map((row) => (
                <tr key={`${row.category}-${row.variant}-${row.utmSource}`} className="border-b border-line last:border-0">
                  <td className="px-4 py-3 text-navy">{row.category}</td>
                  <td className="px-4 py-3">{row.variant === "a" ? "A" : row.variant === "b" ? "B" : row.variant}</td>
                  <td className="px-4 py-3">{row.utmSource}</td>
                  <td className="px-4 py-3">{row.freeAudits}</td>
                  <td className="px-4 py-3">{row.purchases}</td>
                  <td className="px-4 py-3">
                    {row.conversionRate == null ? "n/a" : `${Math.round(row.conversionRate * 100)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 text-sm text-muted">
        Cost per sale is spend divided by purchases. Spend is not imported yet.
      </p>
    </main>
  );
}
