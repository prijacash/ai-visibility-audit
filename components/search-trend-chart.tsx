import type { SearchTrend } from "@/lib/content/search-trend";

const WIDTH = 640;
const HEIGHT = 280;
const PAD = { left: 52, right: 16, top: 18, bottom: 36 };

function formatUsers(millions: number): string {
  if (millions >= 1000) {
    const billions = millions / 1000;
    return `${Number.isInteger(billions) ? billions : billions.toFixed(1)}B`;
  }
  return `${millions}M`;
}

/**
 * ChatGPT weekly-user line. Renders nothing when there are no sourced points.
 * Google is not plotted on this axis.
 */
export function SearchTrendChart({ trend }: { trend: SearchTrend | null }) {
  if (!trend || trend.points.length < 2) return null;

  const times = trend.points.map((point) => new Date(point.date).getTime());
  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);
  const maxUsers = Math.max(...trend.points.map((point) => point.weeklyUsersMillions));
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;

  const coords = trend.points.map((point) => {
    const time = new Date(point.date).getTime();
    const x = PAD.left + ((time - minTime) / (maxTime - minTime)) * innerW;
    const y = PAD.top + (1 - point.weeklyUsersMillions / maxUsers) * innerH;
    return { ...point, x, y };
  });
  const line = coords.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `${PAD.left},${PAD.top + innerH} ${line} ${coords[coords.length - 1].x},${PAD.top + innerH}`;
  const yTicks = [0, 400, 800, 1200].filter((tick) => tick <= maxUsers);

  return (
    <section id="where-search" className="mx-auto max-w-6xl px-4 py-12" aria-labelledby="search-trend-title">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal">And search is changing</p>
      <h2 id="search-trend-title" className="display mt-2 max-w-3xl text-3xl text-navy sm:text-4xl">
        {trend.title}
      </h2>
      <div className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(16rem,0.7fr)]">
        <figure className="rounded-3xl border border-line bg-white p-4 sm:p-5">
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={trend.caption} className="h-auto w-full">
            {yTicks.map((tick) => {
              const y = PAD.top + (1 - tick / maxUsers) * innerH;
              return (
                <g key={tick}>
                  <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y} y2={y} stroke="#d5e0ee" />
                  <text x={PAD.left - 8} y={y + 4} textAnchor="end" fill="#5c6b82" fontSize="12">
                    {formatUsers(tick)}
                  </text>
                </g>
              );
            })}
            <polygon points={area} fill="#0c8a68" opacity="0.16" />
            <polyline points={line} fill="none" stroke="#0c8a68" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            {[2024, 2025, 2026].map((year) => {
              const time = new Date(`${year}-01-01`).getTime();
              if (time <= minTime || time >= maxTime) return null;
              const x = PAD.left + ((time - minTime) / (maxTime - minTime)) * innerW;
              return (
                <text key={year} x={x} y={HEIGHT - 12} textAnchor="middle" fill="#5c6b82" fontSize="12">
                  {year}
                </text>
              );
            })}
            {coords.map((point) => (
              <circle key={point.date} cx={point.x} cy={point.y} r="4.5" fill="#0b1f3a" />
            ))}
          </svg>
          <ol className="mt-3 flex flex-wrap gap-2">
            {trend.points.map((point) => (
              <li key={point.date} className="rounded-full bg-sand px-3 py-1 text-xs text-navy">
                {point.label} · {formatUsers(point.weeklyUsersMillions)}
              </li>
            ))}
          </ol>
          <figcaption className="mt-2 text-sm leading-6 text-muted">{trend.caption}</figcaption>
        </figure>
        <ul className="grid gap-4">
          {trend.stats.map((stat) => (
            <li key={stat.source.href} className="rounded-3xl border border-line bg-white p-5">
              <p className="text-base leading-7 text-navy">{stat.text}</p>
              <a href={stat.source.href} className="mt-3 inline-block text-sm font-medium text-teal underline-offset-4 hover:underline">
                {stat.source.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-4 text-sm leading-6 text-muted">
        Sources:{" "}
        {trend.points.map((point, index) => (
          <span key={point.date}>
            {index > 0 ? " · " : ""}
            <a href={point.source.href} className="text-navy underline-offset-4 hover:underline">
              {point.source.label}
            </a>{" "}
            ({formatUsers(point.weeklyUsersMillions)}, {point.label})
          </span>
        ))}
        {trend.stats.map((stat) => (
          <span key={stat.source.href}>
            {" · "}
            <a href={stat.source.href} className="text-navy underline-offset-4 hover:underline">
              {stat.source.label}
            </a>
          </span>
        ))}
      </p>
    </section>
  );
}
