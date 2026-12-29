import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getClientIp, hashPassword, setCustomerSessionCookie } from "@/lib/security";
import { customerRegisterSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = customerRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    const existing = await db.findCustomerByEmail(parsed.data.email);
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    const customer = await db.createCustomer({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      password_hash: hashPassword(parsed.data.password),
    });
    await setCustomerSessionCookie({ id: customer.id, name: customer.name, email: customer.email });
    await db.logAudit({
      actor_type: "customer",
      actor_id: customer.id,
      actor_name: customer.email || customer.name,
      action: "CUSTOMER_REGISTERED",
      entity_type: "customers",
      entity_id: customer.id,
      details: {},
      ip_address: getClientIp(req),
    });
    return NextResponse.json({
      customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 400 }
    );
  }
}
