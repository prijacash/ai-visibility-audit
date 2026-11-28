"use client";

import { useSyncExternalStore } from "react";
import type { AuditInput, PriceVariant, Utm } from "@/lib/types";
import type { AuditOffer } from "@/lib/present";

export const VARIANT_KEY = "ava-variant";
export const UTM_KEY = "ava-utm";
export const VARIANT_LOGGED_KEY = "ava-variant-logged";

const EMPTY_UTM: Utm = {};

export type StoredOffer = {
  id: string;
  input: AuditInput;
  variant: PriceVariant;
  utm: Utm;
};

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = () => listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function emit() {
  for (const listener of listeners) listener();
}

export function offerKey(id: string): string {
  return `ava-offer:${id}`;
}

export function resultKey(id: string): string {
  return `ava-result:${id}`;
}

export function readVariant(): PriceVariant | null {
  const value = window.localStorage.getItem(VARIANT_KEY);
  return value === "a" || value === "b" ? value : null;
}

export function writeVariant(variant: PriceVariant): void {
  window.localStorage.setItem(VARIANT_KEY, variant);
  document.cookie = `${VARIANT_KEY}=${variant}; Path=/; Max-Age=31536000; SameSite=Lax`;
  emit();
}

export function ensureVariant(): PriceVariant {
  const existing = readVariant();
  if (existing) return existing;
  const next: PriceVariant = Math.random() < 0.5 ? "a" : "b";
  writeVariant(next);
  return next;
}

const utmCache: { raw: string | null; value: Utm } = { raw: null, value: EMPTY_UTM };

export function readStoredUtm(): Utm {
  const raw = window.localStorage.getItem(UTM_KEY);
  if (utmCache.raw === raw) return utmCache.value;
  let value = EMPTY_UTM;
  if (raw) {
    try {
      value = JSON.parse(raw) as Utm;
    } catch {
      value = EMPTY_UTM;
    }
  }
  utmCache.raw = raw;
  utmCache.value = value;
  return value;
}

export function captureUtm(): Utm {
  const params = new URLSearchParams(window.location.search);
  const fromUrl: Utm = {
    source: params.get("utm_source") ?? undefined,
    medium: params.get("utm_medium") ?? undefined,
    campaign: params.get("utm_campaign") ?? undefined,
    content: params.get("utm_content") ?? undefined,
    term: params.get("utm_term") ?? undefined,
  };
  if (Object.values(fromUrl).some(Boolean)) {
    window.localStorage.setItem(UTM_KEY, JSON.stringify(fromUrl));
    utmCache.raw = null;
    emit();
    return readStoredUtm();
  }
  return readStoredUtm();
}

export function useVariant(serverFallback: PriceVariant | null = null): PriceVariant | null {
  return useSyncExternalStore(subscribe, readVariant, () => serverFallback);
}

export function useUtm(): Utm {
  return useSyncExternalStore(subscribe, readStoredUtm, () => EMPTY_UTM);
}

const offerCache = new Map<string, { raw: string | null; offer: StoredOffer | null }>();

export function loadOffer(id: string): StoredOffer | null {
  const raw = window.sessionStorage.getItem(offerKey(id));
  const hit = offerCache.get(id);
  if (hit && hit.raw === raw) return hit.offer;
  let offer: StoredOffer | null = null;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as StoredOffer;
      if (parsed.input?.businessName && parsed.input.email) offer = parsed;
    } catch {
      offer = null;
    }
  }
  offerCache.set(id, { raw, offer });
  return offer;
}

export function saveOffer(offer: StoredOffer): void {
  window.sessionStorage.setItem(offerKey(offer.id), JSON.stringify(offer));
  offerCache.delete(offer.id);
  emit();
}

const resultCache = new Map<string, { raw: string | null; offer: AuditOffer | null }>();

export function loadResult(id: string): AuditOffer | null {
  const raw = window.sessionStorage.getItem(resultKey(id));
  const hit = resultCache.get(id);
  if (hit && hit.raw === raw) return hit.offer;
  let offer: AuditOffer | null = null;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as AuditOffer;
      if (parsed.id === id) offer = parsed;
    } catch {
      offer = null;
    }
  }
  resultCache.set(id, { raw, offer });
  return offer;
}

export function saveResult(offer: AuditOffer): void {
  window.sessionStorage.setItem(resultKey(offer.id), JSON.stringify(offer));
  resultCache.delete(offer.id);
  emit();
}

export function useStoredOffer(id: string): StoredOffer | null {
  return useSyncExternalStore(subscribe, () => loadOffer(id), () => null);
}

export function useStoredResult(id: string): AuditOffer | null {
  return useSyncExternalStore(subscribe, () => loadResult(id), () => null);
}
