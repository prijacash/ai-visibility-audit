import type { PriceVariant } from "@/lib/types";

export const DEFAULT_PRICE_A_CENTS = 4900;
export const DEFAULT_PRICE_B_CENTS = 7900;

function readCents(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 100 || parsed > 100_000) return fallback;
  return parsed;
}

export function priceCents(variant: PriceVariant): number {
  return variant === "a"
    ? readCents("PRICE_A_CENTS", DEFAULT_PRICE_A_CENTS)
    : readCents("PRICE_B_CENTS", DEFAULT_PRICE_B_CENTS);
}

export function formatUsd(cents: number): string {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}

export function priceDisplay(variant: PriceVariant): string {
  return formatUsd(priceCents(variant));
}

export function stripePriceId(variant: PriceVariant): string | undefined {
  const name = variant === "a" ? "STRIPE_PRICE_ID_A" : "STRIPE_PRICE_ID_B";
  const value = process.env[name]?.trim();
  return value || undefined;
}
