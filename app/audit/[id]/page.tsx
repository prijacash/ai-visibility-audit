import { cookies } from "next/headers";
import { AuditScreen } from "@/components/audit-screen";
import { runAudit } from "@/lib/agent/run";
import { priceDisplay, spyPriceDisplay } from "@/lib/billing/prices";
import { getCheckoutMode } from "@/lib/config";
import { profileById } from "@/lib/demo/catalog";
import { toFreeAudit, type AuditOffer } from "@/lib/present";
import type { PriceVariant } from "@/lib/types";

export default async function AuditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ checkout?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const jar = await cookies();
  const variant: PriceVariant = jar.get("ava-variant")?.value === "b" ? "b" : "a";
  const profile = profileById(id);
  let initial: AuditOffer | null = null;
  if (profile) {
    const record = await runAudit(profile.input, "free");
    initial = {
      ...toFreeAudit(record),
      variant,
      price: priceDisplay(variant),
      checkout: getCheckoutMode(),
    };
  }

  return (
    <main>
      <AuditScreen
        id={id}
        initial={initial}
        cancelled={query.checkout === "cancel"}
        prices={{ a: priceDisplay("a"), b: priceDisplay("b") }}
        spyPrices={{ a: spyPriceDisplay("a"), b: spyPriceDisplay("b") }}
        checkout={getCheckoutMode()}
      />
    </main>
  );
}
