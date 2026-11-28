import { AuditForm } from "@/components/audit-form";
import { Frame } from "@/components/shell";
import { listFixtureCards } from "@/lib/demo/catalog";

const steps = [
  {
    title: "Write the local questions",
    body: "The agent turns the category and the city into the kind of prompt a customer types: best HVAC in Irvine, who to hire, recommendations.",
  },
  {
    title: "Read the answers",
    body: "Each assistant is asked through its own adapter. A parser records whether the business is named, where it sits in the list, and which competitors are named.",
  },
  {
    title: "Score it and say what to fix",
    body: "Mention rate, list position, how many assistants name the business, and a short presence check become one score. The free result shows the first two fixes.",
  },
];

export default function Home() {
  const samples = listFixtureCards();
  return (
    <Frame>
      <section className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,28rem)] lg:py-12">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-orange-deep">Generative engine optimization</p>
          <h1 className="display mt-3 text-4xl leading-tight text-ink sm:text-6xl">
            Is ChatGPT sending customers to your competitors?
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            People ask ChatGPT, Perplexity, Gemini, Google AI Overviews, and Grok who to hire nearby. This audit runs
            those questions, tells you if your business is named, and lists who shows up instead.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2 text-sm">
            {["ChatGPT", "Perplexity", "Gemini", "Google AI Overviews", "Grok"].map((name) => (
              <li key={name} className="rounded-full border border-line bg-cream px-3 py-1">
                {name}
              </li>
            ))}
          </ul>
        </div>
        <AuditForm samples={samples} />
      </section>
      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-8 sm:grid-cols-3">
        {steps.map((step, index) => (
          <article key={step.title} className="card p-5">
            <p className="text-sm text-teal">{index + 1}</p>
            <h2 className="display mt-2 text-2xl">{step.title}</h2>
            <p className="mt-2 text-sm text-muted">{step.body}</p>
          </article>
        ))}
      </section>
      <section id="method" className="mx-auto max-w-6xl px-4 py-8">
        <h2 className="display text-3xl text-teal-deep">What the agent actually does</h2>
        <ol className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          {[
            ["generate_queries", "Write four local-intent questions from the category and area."],
            ["query_engines", "Ask each assistant through a swappable adapter. Demo mode uses prepared answers."],
            ["parse_mentions", "Read numbered lists for the business, its position, and the other names."],
            ["audit_website", "Check FAQ content, schema.org, NAP consistency, contact, and booking. PageSpeed on the full report."],
            ["fetch_profiles", "Look up Google Business and Yelp through SerpApi or Outscraper, when a key exists."],
            ["score", "Turn mentions, position, coverage, and presence into a 0–100 score."],
            ["write_fix_plan", "Order the fixes. A model can rewrite the paid plan when a planner key is set."],
          ].map(([tool, text]) => (
            <li key={tool} className="card p-4">
              <p className="font-semibold">{tool}</p>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </Frame>
  );
}
