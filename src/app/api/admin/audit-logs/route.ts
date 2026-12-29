import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security";

export async function GET() {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  const logs = await db.getAuditLogs(200);
  return NextResponse.json({ logs });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  try {
    const cleared = await db.clearAuditLogs();
    await db.logAudit({
      actor_type: "admin",
      actor_id: auth.session.sub,
      actor_name: auth.session.username || auth.session.name,
      action: "AUDIT_LOGS_CLEARED",
      entity_type: "audit_logs",
      entity_id: null,
      details: { cleared_count: cleared },
      ip_address: getClientIp(req),
    });
    return NextResponse.json({ cleared });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to clear audit logs." },
      { status: 500 }
    );
  }
}
