import { LandingHero } from "@/components/landing-hero";
import { SampleHighlights } from "@/components/sample-highlights";
import { SearchTrendChart } from "@/components/search-trend-chart";
import { showcaseAudit } from "@/lib/agent/run";
import { auditPriceCents, formatUsd, spyPriceCents } from "@/lib/billing/prices";
import { searchTrend } from "@/lib/content/search-trend";
import { SAMPLE_CHOICES } from "@/lib/demo/choices";

const STEPS = [
  ["1", "Enter your business", "Name, city, category, and website. The free check starts from that."],
  ["2", "Get your free score", "You see an SEO score out of 100, where you rank on Google, and your top 3 problems by name."],
  ["3", "Unlock the fixes", "The Full Audit explains each problem and lists the steps. Competitor Spy is an optional add-on at checkout."],
] as const;

export default function HomePage() {
  const sample = showcaseAudit(SAMPLE_CHOICES[0].input);
  const audit = formatUsd(auditPriceCents());
  const spy = formatUsd(spyPriceCents("a"));
  const total = formatUsd(auditPriceCents() + spyPriceCents("a"));

  return (
    <main>
      <LandingHero />
      <SearchTrendChart trend={searchTrend} />

      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="display text-3xl text-navy sm:text-4xl">How it works</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map(([step, title, body]) => (
            <article key={step} className="rounded-3xl border border-line bg-white p-5">
              <p className="text-sm font-semibold text-teal">Step {step}</p>
              <h3 className="mt-2 text-xl font-semibold text-navy">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
            </article>
          ))}
        </div>
      </section>

      <SampleHighlights record={sample} />

      <section id="pricing" className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="display text-3xl text-navy sm:text-4xl">Pricing</h2>
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <article className="rounded-3xl border border-line bg-white p-5">
            <h3 className="text-lg font-semibold text-navy">Free score ($0)</h3>
            <ul className="mt-4 grid gap-2 text-sm leading-6 text-ink">
              <li>SEO score out of 100</li>
              <li>Where you rank on Google for your main search</li>
              <li>Your top 3 problems (named, not explained)</li>
            </ul>
            <a href="#audit-form" className="mt-5 inline-flex rounded-xl bg-teal px-4 py-3 text-sm font-semibold text-white hover:bg-teal-bright">
              Check my score
            </a>
          </article>
          <article className="rounded-3xl border border-navy bg-white p-5">
            <h3 className="text-lg font-semibold text-navy">Full Audit ({audit})</h3>
            <ul className="mt-4 grid gap-2 text-sm leading-6 text-ink">
              <li>Every finding across Google rank, reviews, website, listings and ChatGPT</li>
              <li>Why each problem hurts you</li>
              <li>Step-by-step fix list in priority order</li>
              <li>Downloadable PDF report</li>
            </ul>
          </article>
          <article className="rounded-3xl border border-line bg-white p-5">
            <h3 className="text-lg font-semibold text-navy">Competitor Spy (+{spy} add-on, {total} total)</h3>
            <p className="mt-1 text-sm text-muted">Add-on to the Full Audit only.</p>
            <ul className="mt-4 grid gap-2 text-sm leading-6 text-ink">
              <li>Your top 3 local competitors side by side</li>
              <li>&apos;They have / You don&apos;t&apos; table</li>
              <li>&apos;Steal these moves&apos; action list</li>
            </ul>
          </article>
        </div>
      </section>
    </main>
  );
}
