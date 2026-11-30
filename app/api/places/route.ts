import { lookupPlaces } from "@/lib/places/lookup";
import { allow, clientKey } from "@/lib/rate";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const schema = z.object({
  businessName: z.string().trim().min(2, "Enter the business name.").max(80),
  city: z.string().trim().min(2, "Enter a city or area.").max(80),
  category: z.string().trim().min(2, "Enter a category.").max(60),
});

export async function POST(request: Request) {
  if (!allow(clientKey(request, "places"), 20, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many lookups. Wait a few minutes." }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Enter the business name, city, and category." }, { status: 400 });
  }
  try {
    const result = await lookupPlaces(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The listing lookup failed.";
    return NextResponse.json({ error: message, matches: [], source: "live" }, { status: 200 });
  }
}
