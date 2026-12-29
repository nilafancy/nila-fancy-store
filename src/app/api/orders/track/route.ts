import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const orderNumber = searchParams.get("orderNumber") || "";
  const phone = searchParams.get("phone") || undefined;
  if (!orderNumber.trim()) {
    return NextResponse.json({ error: "Enter an order number." }, { status: 400 });
  }
  const order = await db.getOrderByNumber(orderNumber, phone);
  if (!order) {
    return NextResponse.json({ error: "Order not found. Check your order number and phone." }, { status: 404 });
  }
  return NextResponse.json({
    order: {
      id: order.id,
      order_number: order.order_number,
      channel: order.channel,
      customer_name: order.customer_name,
      order_status: order.order_status,
      payment_method: order.payment_method,
      payment_status: order.payment_status,
      subtotal_paise: order.subtotal_paise,
      discount_paise: order.discount_paise,
      gst_paise: order.gst_paise,
      delivery_charge_paise: order.delivery_charge_paise,
      total_paise: order.total_paise,
      created_at: order.created_at,
      updated_at: order.updated_at,
      items: order.items,
      invoice: order.invoice,
      payment: order.payment
        ? {
            status: order.payment.status,
            transaction_ref: order.payment.transaction_ref,
            rejection_reason: order.payment.rejection_reason,
          }
        : null,
    },
  });
}
