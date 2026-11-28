import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-line/80 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="flex items-center gap-2 text-navy">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy text-xs font-semibold text-teal-bright">
            AI
          </span>
          <span className="text-sm font-semibold tracking-tight sm:text-base">AI Visibility Audit</span>
        </Link>
        <p className="hidden text-sm text-muted sm:block">Local businesses, scored across answer engines</p>
      </div>
    </header>
  );
}
