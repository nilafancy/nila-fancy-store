import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security";
import { stockAdjustmentSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin", "manager", "staff"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const parsed = stockAdjustmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid adjustment" }, { status: 400 });
    }
    const product = await db.adjustStock({
      ...parsed.data,
      adminId: auth.session.sub,
    });
    await db.logAudit({
      actor_type: "admin",
      actor_id: auth.session.sub,
      actor_name: auth.session.username || auth.session.name,
      action: "STOCK_ADJUSTED",
      entity_type: "products",
      entity_id: product.id,
      details: { ...parsed.data, new_qty: product.stock_qty },
      ip_address: getClientIp(req),
    });
    return NextResponse.json({ product });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to adjust stock" },
      { status: 400 }
    );
  }
}
