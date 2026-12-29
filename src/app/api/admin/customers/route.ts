import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const [customers, orders] = await Promise.all([db.listCustomers(), db.listOrders()]);
  const enriched = customers.map((c) => {
    const cOrders = orders.filter((o) => o.customer_id === c.id);
    const totalSpentPaise = cOrders
      .filter((o) => o.order_status !== "cancelled" && o.order_status !== "returned")
      .reduce((s, o) => s + o.total_paise, 0);
    return { ...c, order_count: cOrders.length, total_spent_paise: totalSpentPaise };
  });
  return NextResponse.json({ customers: enriched });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin", "manager", "cashier"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    if (!body.name || String(body.name).trim().length < 2) {
      return NextResponse.json({ error: "Customer name is required" }, { status: 400 });
    }
    const customer = await db.createCustomer({
      name: String(body.name).trim(),
      email: body.email ? String(body.email).trim() : null,
      phone: body.phone ? String(body.phone).trim() : null,
      address_line1: body.address_line1 ? String(body.address_line1).trim() : null,
      city: body.city ? String(body.city).trim() : null,
      state: body.state ? String(body.state).trim() : null,
      pincode: body.pincode ? String(body.pincode).trim() : null,
    });
    return NextResponse.json({ customer }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to add customer" },
      { status: 400 }
    );
  }
}
