import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getClientIp, getCustomerSession } from "@/lib/security";
import { checkoutOrderSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = checkoutOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid checkout details" },
        { status: 400 }
      );
    }

    const settings = await db.getStoreSettings();
    const { payment_method, transaction_ref, screenshot_url, screenshot_public_id } = parsed.data;

    if (payment_method === "upi_qr" && !settings.enable_upi_qr) {
      return NextResponse.json({ error: "UPI QR payment is currently disabled." }, { status: 400 });
    }
    if (payment_method === "cod" && !settings.enable_cod) {
      return NextResponse.json({ error: "Cash on Delivery is currently disabled." }, { status: 400 });
    }
    if (payment_method === "pay_at_store" && !settings.enable_pay_at_store) {
      return NextResponse.json({ error: "Pay at Store is currently disabled." }, { status: 400 });
    }
    if (payment_method === "upi_qr" && !transaction_ref && !screenshot_url) {
      return NextResponse.json(
        { error: "Please provide the UPI transaction reference ID or upload your payment screenshot." },
        { status: 400 }
      );
    }

    const customerSession = await getCustomerSession();
    const order = await db.createOrderAtomic({
      channel: "online",
      customer_id: customerSession?.sub || null,
      customer_name: parsed.data.customer_name,
      customer_email: parsed.data.customer_email || null,
      customer_phone: parsed.data.customer_phone,
      shipping_address: parsed.data.shipping_address || null,
      shipping_city: parsed.data.shipping_city || null,
      shipping_state: parsed.data.shipping_state || null,
      shipping_pincode: parsed.data.shipping_pincode || null,
      payment_method,
      transaction_ref: transaction_ref || null,
      screenshot_url: screenshot_url || null,
      screenshot_public_id: screenshot_public_id || null,
      notes: parsed.data.notes || null,
      items: parsed.data.items,
    });

    await db.logAudit({
      actor_type: customerSession ? "customer" : "system",
      actor_id: customerSession?.sub || null,
      actor_name: parsed.data.customer_name,
      action: "ONLINE_ORDER_CREATED",
      entity_type: "orders",
      entity_id: order.id,
      details: { order_number: order.order_number, total_paise: order.total_paise, payment_method },
      ip_address: getClientIp(req),
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not place order" },
      { status: 400 }
    );
  }
}
