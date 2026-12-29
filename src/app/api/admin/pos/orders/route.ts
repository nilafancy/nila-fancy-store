import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security";
import { posOrderSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin", "manager", "cashier", "staff"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const parsed = posOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid POS bill" }, { status: 400 });
    }
    const isSuperAdmin = auth.session.adminRole === "super_admin";
    const order = await db.createOrderAtomic({
      channel: "pos",
      customer_id: parsed.data.customer_id || null,
      customer_name: parsed.data.customer_name || "Walk-in Customer",
      customer_phone: parsed.data.customer_phone || null,
      customer_email: parsed.data.customer_email || null,
      discount_paise: isSuperAdmin ? parsed.data.discount_paise : 0,
      override_gst_percent: isSuperAdmin ? parsed.data.override_gst_percent ?? null : null,
      payment_method: parsed.data.payment_method,
      cash_received_paise: parsed.data.cash_received_paise ?? null,
      cash_amount_paise: parsed.data.cash_amount_paise ?? null,
      upi_amount_paise: parsed.data.upi_amount_paise ?? null,
      transaction_ref: parsed.data.transaction_ref || null,
      notes: parsed.data.notes || null,
      items: parsed.data.items,
      adminId: auth.session.sub,
    });
    await db.logAudit({
      actor_type: "admin",
      actor_id: auth.session.sub,
      actor_name: auth.session.username || auth.session.name,
      action: "POS_SALE_COMPLETED",
      entity_type: "orders",
      entity_id: order.id,
      details: { order_number: order.order_number, total_paise: order.total_paise, method: order.payment_method },
      ip_address: getClientIp(req),
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "POS billing failed" },
      { status: 400 }
    );
  }
}
