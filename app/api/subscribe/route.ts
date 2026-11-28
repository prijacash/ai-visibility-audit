import { z } from "zod";

import { subscriptionStubMessage } from "@/lib/billing/subscription";
import { getConfig } from "@/lib/config";
import { newEventId } from "@/lib/ids";
import { appendEvent } from "@/lib/store";

const bodySchema = z.object({
  auditId: z.string().max(40).optional(),
  category: z.string().max(80).optional(),
  variant: z.enum(["a", "b"]).optional(),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Could not save that." }, { status: 400 });
  await appendEvent({
    id: newEventId(),
    type: "subscribe_interest",
    at: new Date().toISOString(),
    mode: getConfig().mode,
    ...parsed.data,
  });
  return Response.json({ status: "stub", message: subscriptionStubMessage() });
}
