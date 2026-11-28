import { authorizeReport } from "@/lib/billing/access";
import { runAudit } from "@/lib/agent/run";
import { getEmailMode } from "@/lib/config";
import { renderReportEmail } from "@/lib/email/message";
import { allow, clientKey } from "@/lib/rate";
import { reportAccessSchema, utmOf } from "@/lib/validation";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!allow(clientKey(request, "report"), 20, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many report requests. Wait a few minutes." }, { status: 429 });
  }
  const parsed = reportAccessSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "The report request is not valid." }, { status: 400 });
  }

  const id = parsed.data.id ?? "";
  if (!id) {
    return NextResponse.json({ error: "Missing audit id." }, { status: 400 });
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
  const email = getEmailMode() === "preview" ? renderReportEmail(record) : null;
  return NextResponse.json({
    record,
    email,
    emailMode: getEmailMode(),
  });
}
