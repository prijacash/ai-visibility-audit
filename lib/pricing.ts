import type { PriceVariant } from "@/lib/types";

export const DEFAULT_PRICE_A_CENTS = 4900;
export const DEFAULT_PRICE_B_CENTS = 7900;
export const VARIANT_COOKIE = "ava_variant";

export type PriceTable = { a: number; b: number };

export function parseVariant(value: string | null | undefined): PriceVariant | null {
  return value === "a" || value === "b" ? value : null;
}

/** Stable 50/50 split. `random` is in [0, 1). */
export function assignVariant(random: number): PriceVariant {
  return random < 0.5 ? "a" : "b";
}

export function priceCents(variant: PriceVariant, prices: PriceTable): number {
  return variant === "a" ? prices.a : prices.b;
}

export function parsePriceCents(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 50 || parsed > 100_000) return fallback;
  return parsed;
}

export function formatPrice(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
