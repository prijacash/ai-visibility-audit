export function ScoreRing({ score }: { score: number }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;
  const tone = score < 40 ? "var(--orange)" : score < 70 ? "var(--ink)" : "var(--teal)";
  return (
    <div className="relative grid h-36 w-36 place-items-center">
      <svg viewBox="0 0 120 120" className="h-36 w-36 -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--line)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={tone}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <p className="absolute text-center">
        <span className="display block text-4xl leading-none">{score}</span>
        <span className="text-xs uppercase tracking-wide text-muted">of 100</span>
      </p>
      <span className="sr-only">Score {score} out of 100</span>
    </div>
  );
}
