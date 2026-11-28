import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>Local SEO Audit. Google rank, reviews, site health, and listings, plus what ChatGPT says.</p>
        <Link href="/insights" className="font-medium text-navy underline-offset-4 hover:underline">
          Ad test log
        </Link>
      </div>
    </footer>
  );
}
