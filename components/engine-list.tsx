import { ENGINE_SHORT, type EngineSummary } from "@/lib/types";

export function EngineList({ engines }: { engines: EngineSummary[] }) {
  return (
    <ul className="grid gap-3">
      {engines.map((engine) => {
        const ahead = engine.status !== "mentioned" && engine.competitors.length > 0;
        const trailing = engine.status === "mentioned" && engine.bestPosition != null && engine.bestPosition > 1;
        return (
          <li key={engine.engine} className="rounded-2xl border border-line bg-white px-4 py-3">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy text-[11px] font-semibold tracking-wide text-white">
                {ENGINE_SHORT[engine.engine]}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-navy">{engine.label}</h3>
                  <Status engine={engine} />
                </div>
                {engine.detail ? <p className="mt-1 text-sm text-muted">{engine.detail}</p> : null}
                {engine.competitors.length > 0 ? (
                  <p className={`mt-2 text-sm ${ahead || trailing ? "text-alert" : "text-muted"}`}>
                    {ahead ? "Named instead: " : trailing ? "Ahead of you: " : "Also named: "}
                    {engine.competitors.join(", ")}
                  </p>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Status({ engine }: { engine: EngineSummary }) {
  if (engine.status === "unchecked") {
    return <span className="text-sm text-muted">Not checked</span>;
  }
  if (engine.status === "absent") {
    return (
      <span className="text-sm font-medium text-alert">
        Not mentioned · 0 of {engine.queryCount}
      </span>
    );
  }
  const place = engine.bestPosition ? `best #${engine.bestPosition}` : "unranked";
  return (
    <span className="text-sm font-medium text-teal">
      Mentioned · {place} · {engine.mentionCount} of {engine.queryCount}
    </span>
  );
}
