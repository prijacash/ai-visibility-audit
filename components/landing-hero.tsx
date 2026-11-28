"use client";

import { useEffect, useState } from "react";
import { AuditForm } from "@/components/audit-form";

const EXAMPLES = [
  { category: "HVAC", city: "Irvine" },
  { category: "dentist", city: "Newport Beach" },
  { category: "family lawyer", city: "Costa Mesa" },
] as const;

export function LandingHero() {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(true);
  const [draft, setDraft] = useState({ category: "", city: "" });
  const category = draft.category.trim();
  const city = draft.city.trim();
  const personalized = category.length > 1 && city.length > 1;
  const example = personalized ? { category, city } : EXAMPLES[index];

  useEffect(() => {
    if (personalized) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    let fade: number | undefined;
    const id = window.setInterval(() => {
      setShown(false);
      fade = window.setTimeout(() => {
        setIndex((current) => (current + 1) % EXAMPLES.length);
        setShown(true);
      }, 180);
    }, 2800);
    return () => {
      window.clearInterval(id);
      if (fade !== undefined) window.clearTimeout(fade);
    };
  }, [personalized]);

  return (
    <section className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(20rem,28rem)] lg:py-16">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal">Local SEO audit</p>
        <h1 className="display mt-3 max-w-xl text-4xl leading-tight text-navy sm:text-5xl">
          Are customers finding you on Google, or your competitors?
        </h1>
        <p className="mt-4 max-w-xl text-lg leading-8 text-navy" aria-live="polite">
          When someone searches for the best{" "}
          <span className={`text-teal transition-opacity duration-200 ${shown || personalized ? "opacity-100" : "opacity-0"}`}>
            {example.category}
          </span>{" "}
          in{" "}
          <span className={`text-teal transition-opacity duration-200 ${shown || personalized ? "opacity-100" : "opacity-0"}`}>
            {example.city}
          </span>
          , do you show up?
        </p>
        <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
          Free local SEO score in 60 seconds, plus what ChatGPT says about you.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#what-you-get" className="rounded-xl border border-navy px-4 py-3 text-sm font-semibold text-navy hover:bg-white">
            See a sample report
          </a>
          <a href="#audit-form" className="rounded-xl bg-teal px-4 py-3 text-sm font-semibold text-white hover:bg-teal-bright">
            Check my business free
          </a>
        </div>
      </div>
      <AuditForm onDraftChange={setDraft} />
    </section>
  );
}
