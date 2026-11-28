import { cookies } from "next/headers";

import { newEventId } from "@/lib/ids";
import { getConfig } from "@/lib/config";
import { assignVariant, parseVariant, priceCents, VARIANT_COOKIE } from "@/lib/pricing";
import { appendEvent } from "@/lib/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const jar = await cookies();
  const override = parseVariant(url.searchParams.get("variant"));
  const existing = parseVariant(jar.get(VARIANT_COOKIE)?.value);
  const variant = override ?? existing ?? assignVariant(Math.random());
  const assigned = !existing || Boolean(override && override !== existing);
  if (!existing && !override) {
    await appendEvent({
      id: newEventId(),
      type: "variant_assigned",
      at: new Date().toISOString(),
      variant,
      mode: getConfig().mode,
    });
  }
  const config = getConfig();
  const response = Response.json({
    variant,
    priceCents: priceCents(variant, config.prices),
    currency: "usd",
  });
  if (assigned || !existing) {
    response.headers.append(
      "set-cookie",
      `${VARIANT_COOKIE}=${variant}; Path=/; Max-Age=${60 * 60 * 24 * 180}; SameSite=Lax`,
    );
  }
  return response;
}
