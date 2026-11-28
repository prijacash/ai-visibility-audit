import { analyticsSummary, recordEvent } from "@/lib/analytics/log";
import { analyticsSchema } from "@/lib/validation";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(analyticsSummary());
}

export async function POST(request: Request) {
  const parsed = analyticsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Event is not valid." }, { status: 400 });
  }
  if (parsed.data.name !== "variant_assigned") {
    return NextResponse.json(
      { error: "This endpoint only records the price-variant assignment." },
      { status: 400 },
    );
  }
  recordEvent({
    name: "variant_assigned",
    variant: parsed.data.variant ?? null,
    category: parsed.data.category ?? null,
    utm: parsed.data.utm,
  });
  return NextResponse.json({ ok: true });
}
