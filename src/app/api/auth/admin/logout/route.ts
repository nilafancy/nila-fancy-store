import { NextResponse } from "next/server";
import { clearAdminSessionCookie, getAdminSession, getClientIp } from "@/lib/security";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const session = await getAdminSession();
  await clearAdminSessionCookie();
  if (session) {
    await db.logAudit({
      actor_type: "admin",
      actor_id: session.sub,
      actor_name: session.username || session.name,
      action: "ADMIN_LOGOUT",
      entity_type: "admin_profiles",
      entity_id: session.sub,
      details: {},
      ip_address: getClientIp(req),
    });
  }
  return NextResponse.json({ ok: true });
}
