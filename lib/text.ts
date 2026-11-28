const STOP = new Set([
  "the",
  "and",
  "of",
  "llc",
  "inc",
  "co",
  "company",
  "services",
  "a",
  "an",
  "for",
]);

export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function nameTokens(value: string): string[] {
  return normalizeName(value)
    .split(" ")
    .filter((token) => token.length > 1 && !STOP.has(token));
}

/**
 * A candidate mentions the business when the normalized name appears as a
 * phrase, or when every business token appears in order as a whole word.
 * Scattered words ("HVAC in Irvine" vs a business named "Irvine HVAC") do
 * not count.
 */
export function mentionsBusiness(text: string, businessName: string): boolean {
  const normalizedText = normalizeName(text);
  const normalizedBusiness = normalizeName(businessName);
  if (!normalizedBusiness || !normalizedText) return false;
  if (normalizedText.includes(normalizedBusiness)) return true;

  const tokens = nameTokens(businessName);
  if (tokens.length < 2) {
    return tokens.length === 1 && tokens[0].length >= 4
      ? normalizedText.split(" ").includes(tokens[0])
      : false;
  }

  const words = normalizedText.split(" ");
  let index = 0;
  for (const word of words) {
    if (word === tokens[index]) {
      index += 1;
      if (index === tokens.length) return true;
    }
  }
  return false;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function uniqueInOrder(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const key = normalizeName(value);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(value.trim());
  }
  return result;
}

export function excerpt(value: string, max = 220): string {
  const compact = value.replace(/\s+/g, " ").trim();
  if (compact.length <= max) return compact;
  return `${compact.slice(0, max - 1).trimEnd()}…`;
}

export function digits(value: string): string {
  return value.replace(/\D/g, "");
}

export function slugify(value: string): string {
  const slug = normalizeName(value).replace(/\s+/g, "-");
  return slug.slice(0, 48) || "business";
}
