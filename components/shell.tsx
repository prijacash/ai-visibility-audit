import type { ReactNode } from "react";
import Link from "next/link";

export function DemoBanner({ mode }: { mode?: "demo" | "live" | "unknown" }) {
  const live = mode === "live";
  return (
    <p className="bg-teal-deep px-4 py-2 text-center text-sm text-cream">
      {live
        ? "Live mode. Configured adapters are calling their APIs. Unconfigured ones are marked not checked."
        : "Demo mode. Results are sample data. No assistant is queried, and nothing is charged unless a Stripe test key is set."}
    </p>
  );
}

export function SiteHeader() {
  return (
    <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
      <Link href="/" className="display text-xl text-teal-deep">
        AI Visibility Audit
      </Link>
      <nav className="flex items-center gap-4 text-sm">
        <Link href="/#method" className="hover:text-teal">
          Method
        </Link>
        <Link href="/analytics" className="hover:text-teal">
          Ad test stats
        </Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted">
      <p>
        AI Visibility Audit is a portfolio project by Prija Cash. The sample businesses are fictional.
        A score is a reading of the answers checked here, not a ranking from any assistant and not a
        promise of customers.
      </p>
    </footer>
  );
}

export function Frame({
  children,
  mode,
}: {
  children: ReactNode;
  mode?: "demo" | "live" | "unknown";
}) {
  return (
    <div>
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-cream focus:px-3 focus:py-2">
        Skip to content
      </a>
      <DemoBanner mode={mode} />
      <SiteHeader />
      <main id="content">{children}</main>
      <SiteFooter />
    </div>
  );
}
