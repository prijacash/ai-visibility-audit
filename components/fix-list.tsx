import type { Fix } from "@/lib/types";

export function FixList({ fixes, start = 1 }: { fixes: Fix[]; start?: number }) {
  return (
    <ol className="grid gap-3">
      {fixes.map((fix, index) => (
        <li key={fix.id} className="rounded-2xl border border-line bg-white p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
            <span>Fix {start + index}</span>
            <span className="rounded-full bg-teal-soft px-2 py-0.5 text-teal">{fix.impact} impact</span>
            <span className="rounded-full bg-sand px-2 py-0.5 text-navy">{fix.effort} effort</span>
          </div>
          <h3 className="mt-2 font-semibold text-navy">{fix.title}</h3>
          <p className="mt-2 text-sm leading-6 text-ink">{fix.why}</p>
          <p className="mt-2 text-sm leading-6 text-muted">{fix.action}</p>
        </li>
      ))}
    </ol>
  );
}
