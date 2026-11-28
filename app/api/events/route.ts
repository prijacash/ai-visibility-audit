import { z } from "zod";

import { getConfig } from "@/lib/config";
import { newEventId } from "@/lib/ids";
import { allowRequest, clientKey } from "@/lib/rate-limit";
import { appendEvent } from "@/lib/store";

const eventSchema = z.object({
  type: z.enum(["page_view", "subscribe_interest"]),
  variant: z.enum(["a", "b"]).optional(),
  category: z.string().trim().max(80).optional(),
  utmSource: z.string().trim().max(120).optional(),
  utmMedium: z.string().trim().max(120).optional(),
  utmCampaign: z.string().trim().max(120).optional(),
  auditId: z.string().trim().max(40).optional(),
});

export async function POST(request: Request) {
  if (!allowRequest(`events:${clientKey(request)}`, 80)) {
    return Response.json({ error: "Too many events from this network." }, { status: 429 });
  }
  const parsed = eventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid event." }, { status: 400 });
  await appendEvent({
    id: newEventId(),
    at: new Date().toISOString(),
    mode: getConfig().mode,
    ...parsed.data,
  });
  return Response.json({ ok: true });
}
