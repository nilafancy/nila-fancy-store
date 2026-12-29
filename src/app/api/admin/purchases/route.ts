import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { purchaseSchema } from "@/lib/validation";
import { getClientIp } from "@/lib/security";

export async function GET() {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  const purchases = await db.listPurchases();
  return NextResponse.json({ purchases });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const parsed = purchaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid purchase" }, { status: 400 });
    }
    const purchase = await db.createPurchase({ ...parsed.data, adminId: auth.session.sub });
    await db.logAudit({
      actor_type: "admin",
      actor_id: auth.session.sub,
      actor_name: auth.session.username || auth.session.name,
      action: "PURCHASE_RECORDED",
      entity_type: "purchases",
      entity_id: purchase.id,
      details: { purchase_number: purchase.purchase_number, total_paise: purchase.total_paise },
      ip_address: getClientIp(req),
    });
    return NextResponse.json({ purchase }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record purchase" },
      { status: 400 }
    );
  }
}
