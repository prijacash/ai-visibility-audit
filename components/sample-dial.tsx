"use client";

import { useEffect, useState } from "react";

const TARGET = 62;

export function SampleDial() {
  const [score, setScore] = useState(TARGET);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    setScore(0);
    const start = performance.now();
    const duration = 1100;
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setScore(Math.round(eased * TARGET));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="product-shot mx-auto w-full max-w-sm px-6 py-7 text-navy">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">Sample score</p>
      <div className="mt-4 flex items-center gap-4">
        <svg viewBox="0 0 140 140" className="h-28 w-28 shrink-0" role="img" aria-label="Sample score 62 out of 100">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#e8eef6" strokeWidth="10" />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#047857"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 70 70)"
          />
          <text x="70" y="66" textAnchor="middle" fill="#0b1530" fontSize="34" fontWeight="800">
            {score}
          </text>
          <text x="70" y="88" textAnchor="middle" fill="#4d5b73" fontSize="11" fontWeight="600">
            out of 100
          </text>
        </svg>
        <div>
          <p className="text-lg font-extrabold tracking-tight">Example only</p>
          <p className="mt-1 text-sm leading-6 text-muted">This dial is a sample. Your free score uses your business.</p>
        </div>
      </div>
    </div>
  );
}
