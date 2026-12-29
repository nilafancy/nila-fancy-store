import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security";
import { orderStatusUpdateSchema } from "@/lib/validation";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const order = await db.getOrderById(id);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  return NextResponse.json({ order });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(["super_admin", "manager", "cashier"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const body = await req.json();
    const parsed = orderStatusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid update" }, { status: 400 });
    }
    const order = await db.updateOrderAndPayment(id, {
      ...parsed.data,
      adminId: auth.session.sub,
    });
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    await db.logAudit({
      actor_type: "admin",
      actor_id: auth.session.sub,
      actor_name: auth.session.username || auth.session.name,
      action: parsed.data.payment_action
        ? `PAYMENT_${parsed.data.payment_action.toUpperCase()}`
        : parsed.data.customer_name || parsed.data.shipping_address !== undefined
          ? "ORDER_DETAILS_UPDATED"
          : parsed.data.payment_status || parsed.data.payment_method || parsed.data.transaction_ref !== undefined
            ? "PAYMENT_UPDATED"
            : "ORDER_STATUS_UPDATED",
      entity_type: "orders",
      entity_id: id,
      details: { order_number: order.order_number, ...parsed.data },
      ip_address: getClientIp(req),
    });
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update order" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(["super_admin", "manager"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const { searchParams } = new URL(req.url);
    const restockItems = searchParams.get("restock") !== "false";

    const result = await db.deleteOrder(id, {
      restockItems,
      adminId: auth.session.sub,
    });
    if (!result.deleted) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    await db.logAudit({
      actor_type: "admin",
      actor_id: auth.session.sub,
      actor_name: auth.session.username || auth.session.name,
      action: "ORDER_DELETED",
      entity_type: "orders",
      entity_id: id,
      details: { order_number: result.orderNumber, restockItems },
      ip_address: getClientIp(req),
    });
    return NextResponse.json({ deleted: true, order_number: result.orderNumber });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete order" },
      { status: 400 }
    );
  }
}
