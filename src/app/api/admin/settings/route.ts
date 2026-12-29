import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security";

export async function GET() {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  const settings = await db.getStoreSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const updated = await db.updateStoreSettings(body);
    await db.logAudit({
      actor_type: "admin",
      actor_id: auth.session.sub,
      actor_name: auth.session.username || auth.session.name,
      action: "SETTINGS_UPDATED",
      entity_type: "store_settings",
      entity_id: "1",
      details: { fields: Object.keys(body) },
      ip_address: getClientIp(req),
    });
    return NextResponse.json({ settings: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update settings" },
      { status: 400 }
    );
  }
}
