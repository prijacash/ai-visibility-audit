import { LandingHero } from "@/components/landing-hero";
import { SampleHighlights } from "@/components/sample-highlights";
import { SearchTrendChart } from "@/components/search-trend-chart";
import { showcaseAudit } from "@/lib/agent/run";
import { searchTrend } from "@/lib/content/search-trend";
import { SAMPLE_CHOICES } from "@/lib/demo/choices";

export default function HomePage() {
  const sample = showcaseAudit(SAMPLE_CHOICES[0].input);

  return (
    <main>
      <LandingHero />
      <SearchTrendChart trend={searchTrend} />
      <SampleHighlights record={sample} />

      <section id="pricing" className="mx-auto max-w-6xl px-4 pb-4">
        <div className="rounded-3xl bg-navy px-6 py-8 text-white sm:flex sm:items-end sm:justify-between sm:gap-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-bright">Full report</p>
            <h2 className="display mt-2 text-3xl">One payment, after the free score</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/80">
              The free check shows your ChatGPT score and the first two fixes. The paid report adds every prompt, what is missing, how to improve your GEO, the website and profile audit, a PDF, and an email. Your price is assigned once for this browser.
            </p>
          </div>
          <a href="#audit-form" className="mt-6 inline-flex rounded-xl bg-teal px-5 py-3 text-sm font-semibold text-white hover:bg-teal-bright sm:mt-0">
            Start the free check
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">Prepared samples</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {SAMPLE_CHOICES.map((choice) => (
            <article key={choice.id} className="rounded-3xl border border-line bg-white p-5">
              <h3 className="font-semibold text-navy">{choice.input.businessName}</h3>
              <p className="mt-1 text-sm text-muted">
                {choice.input.category} · {choice.input.city}
              </p>
              <p className="mt-3 text-sm leading-6 text-ink">{choice.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-12 md:grid-cols-3">
        {[
          ["1", "Ask like a customer", "The audit sends ChatGPT prompts such as “best HVAC in Irvine” and “who should I call near Irvine.” A branded review prompt is kept out of the score."],
          ["2", "Read the answer", "ChatGPT is queried with web search. The parser records whether you were named, your rank, who else appeared, and which sources were cited."],
          ["3", "Fix the gaps", "You get a score and two GEO fixes free. The paid report lists what is missing and the prioritized steps to show up."],
        ].map(([step, title, body]) => (
          <article key={step} className="rounded-3xl border border-line bg-white p-5">
            <p className="text-sm font-semibold text-teal">Step {step}</p>
            <h2 className="mt-2 text-xl font-semibold text-navy">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
