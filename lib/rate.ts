const buckets = new Map<string, number[]>();

export function allow(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    buckets.set(key, recent);
    return false;
  }
  recent.push(now);
  buckets.set(key, recent);
  return true;
}

export function auditRateLimit(): { limit: number; windowMs: number } {
  const limit = Number(process.env.AUDIT_RATE_LIMIT ?? 8);
  const windowMs = Number(process.env.AUDIT_RATE_WINDOW_MS ?? 10 * 60 * 1000);
  return {
    limit: Number.isFinite(limit) && limit >= 1 ? Math.round(limit) : 8,
    windowMs: Number.isFinite(windowMs) && windowMs >= 10_000 ? Math.round(windowMs) : 10 * 60 * 1000,
  };
}

export function clientKey(request: Request, action: string): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return `${action}:${forwarded || "local"}`;
}
