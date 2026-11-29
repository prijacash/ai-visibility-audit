"use client";

import { useEffect, useState } from "react";
import { AuditForm } from "@/components/audit-form";
import { SampleDial } from "@/components/sample-dial";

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
    <section className="bg-[#0B1530] text-white">
      <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(20rem,26rem)] lg:py-16">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#A7F3D0]">Local SEO audit</p>
          <h1 className="display mt-3 max-w-xl text-4xl leading-[1.05] text-white sm:text-5xl">
            Are you losing customers to your competitors?
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-8 text-[#D5DEEE]">
            See where you rank on Google, and who&apos;s beating you. Free SEO score in 60 seconds.
          </p>
          <p className="mt-3 max-w-xl text-base leading-7 text-white" aria-live="polite">
            best{" "}
            <span className={`text-[#6EE7B7] transition-opacity duration-200 ${shown || personalized ? "opacity-100" : "opacity-0"}`}>
              {example.category}
            </span>{" "}
            in{" "}
            <span className={`text-[#6EE7B7] transition-opacity duration-200 ${shown || personalized ? "opacity-100" : "opacity-0"}`}>
              {example.city}
            </span>
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#what-you-get" className="btn-ghost rounded-xl px-4 py-3 text-sm font-semibold">
              See a sample report
            </a>
            <a href="#audit-form" className="btn-primary rounded-xl px-4 py-3 text-sm font-bold">
              Check my score
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-[#D5DEEE]">
            <li className="font-semibold text-white">Built for local businesses</li>
            <li className="flex items-center gap-2"><SearchIcon /> Google</li>
            <li className="flex items-center gap-2"><StarIcon /> Reviews</li>
            <li className="flex items-center gap-2"><ChatIcon /> ChatGPT</li>
          </ul>
        </div>
        <div className="grid gap-5">
          <SampleDial />
          <AuditForm onDraftChange={setDraft} />
        </div>
      </div>
    </section>
  );
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="11" cy="11" r="6" />
      <path d="M16 16l4 4" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
      <path d="M12 3.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.8 7.2 18.1l.9-5.4L4.2 8.9l5.4-.8L12 3.2z" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M5 6.5h14v9H8l-3 3v-12z" />
    </svg>
  );
}
