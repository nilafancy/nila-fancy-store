import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getClientIp, setCustomerSessionCookie, verifyPassword } from "@/lib/security";
import { customerLoginSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = customerLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    const ip = getClientIp(req);
    const rateKey = `cust:${ip}:${parsed.data.email.toLowerCase()}`;
    const rate = await db.checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      return NextResponse.json({ error: "Too many login attempts. Please wait 15 minutes." }, { status: 429 });
    }
    const customer = await db.findCustomerByEmail(parsed.data.email);
    if (!customer || !customer.password_hash || !verifyPassword(parsed.data.password, customer.password_hash)) {
      await db.recordLoginFailure(rateKey);
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    await db.clearLoginAttempts(rateKey);
    await setCustomerSessionCookie({ id: customer.id, name: customer.name, email: customer.email });
    return NextResponse.json({
      customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone },
    });
  } catch (err) {
    console.error("Customer login error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
