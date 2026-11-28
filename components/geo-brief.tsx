import type { Fix, Gap } from "@/lib/types";

export function GapList({ gaps }: { gaps: Gap[] }) {
  if (gaps.length === 0) {
    return <p className="text-sm text-muted">No structural gaps were confirmed in this audit.</p>;
  }
  return (
    <ul className="grid gap-3">
      {gaps.map((gap) => (
        <li key={gap.id} className="rounded-2xl border border-alert/30 bg-alert-bg px-4 py-3">
          <h3 className="font-semibold text-alert">{gap.title}</h3>
          <p className="mt-1 text-sm leading-6 text-ink">{gap.detail}</p>
        </li>
      ))}
    </ul>
  );
}

export function GeoActionList({ actions }: { actions: Fix[] }) {
  return (
    <ol className="grid gap-3">
      {actions.map((action, index) => (
        <li key={action.id} className="rounded-2xl border border-teal/30 bg-teal-soft px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-teal">
            <span>Step {index + 1}</span>
            <span className="rounded-full bg-white px-2 py-0.5">{action.impact} impact</span>
            <span className="rounded-full bg-white px-2 py-0.5 text-navy">{action.effort} effort</span>
          </div>
          <h3 className="mt-2 font-semibold text-navy">{action.title}</h3>
          <p className="mt-1 text-sm leading-6 text-ink">{action.action}</p>
        </li>
      ))}
    </ol>
  );
}
