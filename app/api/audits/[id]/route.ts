import { isAuditId } from "@/lib/ids";
import { readAudit, toPublic } from "@/lib/store";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isAuditId(id)) return Response.json({ error: "Unknown audit." }, { status: 404 });
  const audit = await readAudit(id);
  if (!audit) return Response.json({ error: "This audit is not on this server." }, { status: 404 });
  return Response.json({ audit: toPublic(audit) });
}
