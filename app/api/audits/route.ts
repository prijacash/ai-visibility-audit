import { runFreeAudit } from "@/lib/agent/run";
import { getConfig } from "@/lib/config";
import { newEventId } from "@/lib/ids";
import { assignVariant, parseVariant, VARIANT_COOKIE } from "@/lib/pricing";
import { allowRequest, clientKey } from "@/lib/rate-limit";
import { appendEvent, toPublic, writeAudit } from "@/lib/store";
import { AuditError, type PriceVariant } from "@/lib/types";
import { auditRequestSchema, emptyStringsToUndefined, fieldErrors, readVariantCookie } from "@/lib/validation";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  if (!allowRequest(`audit:${clientKey(request)}`)) {
    return Response.json({ error: "Too many audits from this network. Try again later." }, { status: 429 });
  }
  const parsed = auditRequestSchema.safeParse(emptyStringsToUndefined(await request.json().catch(() => null)));
  if (!parsed.success) {
    return Response.json({ error: "Check the form.", fields: fieldErrors(parsed.error) }, { status: 400 });
  }

  const jar = await cookies();
  const variant: PriceVariant =
    parsed.data.variant ??
    parseVariant(jar.get(VARIANT_COOKIE)?.value) ??
    readVariantCookie(request.headers.get("cookie")) ??
    assignVariant(Math.random());

  try {
    const audit = await runFreeAudit({ ...parsed.data, variant });
    await writeAudit(audit);
    await appendEvent({
      id: newEventId(),
      type: "free_audit_completed",
      at: audit.createdAt,
      variant,
      category: audit.input.category,
      utmSource: audit.input.utmSource,
      utmMedium: audit.input.utmMedium,
      utmCampaign: audit.input.utmCampaign,
      auditId: audit.id,
      priceCents: audit.free.price.cents,
      mode: getConfig().mode,
    });
    const response = Response.json({ audit: toPublic(audit) });
    response.headers.append(
      "set-cookie",
      `${VARIANT_COOKIE}=${variant}; Path=/; Max-Age=${60 * 60 * 24 * 180}; SameSite=Lax`,
    );
    return response;
  } catch (error) {
    const message = error instanceof AuditError ? error.message : "The audit failed.";
    const status = error instanceof AuditError ? 400 : 500;
    if (status === 500) console.error(error);
    return Response.json({ error: message }, { status });
  }
}
