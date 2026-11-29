export function ScoreRing({ score }: { score: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  return (
    <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0" role="img" aria-label={`Score ${score} out of 100`}>
      <circle cx="70" cy="70" r={radius} fill="none" stroke="#d5e0ee" strokeWidth="10" />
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
      <text x="70" y="68" textAnchor="middle" fill="#0b1f3a" fontSize="36" fontFamily="Outfit, Segoe UI, sans-serif" fontWeight="650">
        {score}
      </text>
      <text x="70" y="90" textAnchor="middle" fill="#5c6b82" fontSize="11" fontFamily="Outfit, Segoe UI, sans-serif">
        out of 100
      </text>
    </svg>
  );
}
