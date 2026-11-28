import { z } from "zod";

import { renderReportPdf } from "@/lib/pdf/render";
import type { FullReport } from "@/lib/types";

const reportSchema = z.object({
  sample: z.boolean(),
  business: z.object({
    name: z.string().min(1).max(120),
    city: z.string().max(120),
    category: z.string().max(80),
  }),
  score: z.object({
    overall: z.number(),
    mentions: z.number(),
    answersScored: z.number(),
    enginesMentioned: z.number(),
    enginesScored: z.number(),
  }),
  price: z.object({ cents: z.number() }),
  engines: z.array(z.object({
    label: z.string(),
    status: z.string(),
    mentionCount: z.number(),
    queryCount: z.number(),
    bestPosition: z.number().nullable(),
    note: z.string().nullable(),
  })).max(8),
  narrative: z.string().max(2000),
  queries: z.array(z.string()).max(8),
  answers: z.array(z.object({
    engine: z.string(),
    query: z.string(),
    text: z.string().max(1200),
    mentioned: z.boolean(),
    position: z.number().nullable(),
    note: z.string().optional(),
  })).max(40),
  competitors: z.array(z.object({ name: z.string(), mentions: z.number() })).max(12),
  website: z.object({
    url: z.string(),
    hasFaqContent: z.boolean().nullable(),
    schemaTypes: z.array(z.string()),
    hasContact: z.boolean().nullable(),
    hasBooking: z.boolean().nullable(),
    nap: z.object({
      consistent: z.boolean().nullable(),
      phones: z.array(z.string()),
    }),
    performance: z.number().nullable(),
    seo: z.number().nullable(),
    accessibility: z.number().nullable(),
    pageSpeedNote: z.string().nullable(),
    notes: z.array(z.string()).max(12),
  }),
  google: z.object({
    status: z.string(),
    name: z.string().optional(),
    rating: z.number().optional(),
    reviewCount: z.number().optional(),
    address: z.string().optional(),
    phone: z.string().optional(),
    notes: z.array(z.string()),
  }),
  yelp: z.object({
    status: z.string(),
    name: z.string().optional(),
    rating: z.number().optional(),
    reviewCount: z.number().optional(),
    address: z.string().optional(),
    phone: z.string().optional(),
    notes: z.array(z.string()),
  }),
  fixes: z.array(z.object({
    priority: z.string(),
    title: z.string(),
    why: z.string(),
    action: z.string(),
  })).max(8),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = reportSchema.safeParse(body?.report ?? body);
  if (!parsed.success) return Response.json({ error: "The report could not be turned into a PDF." }, { status: 400 });
  const pdf = await renderReportPdf(parsed.data as FullReport);
  const filename = `ai-visibility-${parsed.data.business.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;
  return new Response(Buffer.from(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${filename}"`,
    },
  });
}
