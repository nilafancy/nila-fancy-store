import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security";
import { bulkOrderActionSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const parsed = bulkOrderActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid bulk request" }, { status: 400 });
  }

  const allowedRoles =
    parsed.data.action === "delete"
      ? (["super_admin", "manager"] as const)
      : (["super_admin", "manager", "cashier"] as const);
  const auth = await requireAdmin([...allowedRoles]);
  if (auth.error) return auth.error;

  const { ids, action, order_status, restock_items, rejection_reason } = parsed.data;
  let processed = 0;
  const errors: string[] = [];

  for (const id of ids) {
    try {
      if (action === "delete") {
        const res = await db.deleteOrder(id, { restockItems: restock_items, adminId: auth.session.sub });
        if (res.deleted) processed++;
      } else if (action === "update_status" && order_status) {
        const updated = await db.updateOrderAndPayment(id, { order_status, adminId: auth.session.sub });
        if (updated) processed++;
      } else if (action === "approve_payment") {
        const updated = await db.updateOrderAndPayment(id, { payment_action: "approve", adminId: auth.session.sub });
        if (updated) processed++;
      } else if (action === "reject_payment") {
        const updated = await db.updateOrderAndPayment(id, {
          payment_action: "reject",
          rejection_reason: rejection_reason || "Rejected via bulk action",
          adminId: auth.session.sub,
        });
        if (updated) processed++;
      }
    } catch (err) {
      errors.push(`${id}: ${err instanceof Error ? err.message : "Failed"}`);
    }
  }

  await db.logAudit({
    actor_type: "admin",
    actor_id: auth.session.sub,
    actor_name: auth.session.username || auth.session.name,
    action: `ORDER_BULK_${action.toUpperCase()}`,
    entity_type: "orders",
    entity_id: null,
    details: { count: processed, requested: ids.length, order_status, restock_items },
    ip_address: getClientIp(req),
  });

  return NextResponse.json({ processed, total: ids.length, errors });
}
