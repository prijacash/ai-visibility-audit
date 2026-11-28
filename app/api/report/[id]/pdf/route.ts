import { authorizeReport } from "@/lib/billing/access";
import { runAudit } from "@/lib/agent/run";
import { buildPdf } from "@/lib/report/pdf";
import { allow, clientKey } from "@/lib/rate";
import { slugify } from "@/lib/text";
import { reportAccessSchema, utmOf } from "@/lib/validation";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!allow(clientKey(request, "pdf"), 20, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many downloads. Wait a few minutes." }, { status: 429 });
  }
  const { id } = await context.params;
  const parsed = reportAccessSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "The download request is not valid." }, { status: 400 });
  }
  const access = await authorizeReport({
    id,
    input: parsed.data.input,
    token: parsed.data.token,
    sessionId: parsed.data.sessionId,
    variant: parsed.data.variant,
    utm: utmOf(parsed.data.utm),
  });
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const record = await runAudit(access.input, "full");
  const pdf = await buildPdf(record);
  const filename = `ai-visibility-audit-${slugify(record.input.businessName)}.pdf`;
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${filename}"`,
    },
  });
}
