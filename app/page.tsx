import { AuditForm } from "@/components/audit-form";
import { SAMPLE_CHOICES } from "@/lib/demo/choices";

const engines = ["ChatGPT", "Perplexity", "Gemini", "Google AI Overviews", "Grok"];

export default function HomePage() {
  return (
    <main>
      <section className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(20rem,28rem)] lg:py-16">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal">Generative engine optimization</p>
          <h1 className="display mt-3 max-w-xl text-4xl leading-tight text-navy sm:text-5xl">
            Is ChatGPT sending customers to your competitors?
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-muted">
            People now ask an assistant for a plumber, a dentist, or a lawyer the way they used to ask Google. This audit checks whether those assistants name your business, who they name instead, and the first fixes that make you easier to recommend.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {engines.map((engine) => (
              <li key={engine} className="rounded-full border border-line bg-white px-3 py-1 text-sm text-navy">
                {engine}
              </li>
            ))}
          </ul>
        </div>
        <AuditForm />
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">Prepared samples</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {SAMPLE_CHOICES.map((sample) => (
            <article key={sample.id} className="rounded-3xl border border-line bg-white p-5">
              <h3 className="font-semibold text-navy">{sample.input.businessName}</h3>
              <p className="mt-1 text-sm text-muted">
                {sample.input.category} · {sample.input.city}
              </p>
              <p className="mt-3 text-sm leading-6 text-ink">{sample.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-12 md:grid-cols-3">
        {[
          ["1", "Ask like a customer", "The agent writes local prompts such as “best HVAC in Irvine” and keeps a branded review prompt out of the score."],
          ["2", "Read the answers", "Each engine is queried through its own adapter. The parser records whether you were named, where you ranked, and who else appeared."],
          ["3", "Fix the gaps", "You get a score, the two highest-leverage fixes free, and a paid report covering the site, Google Business, and Yelp."],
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
