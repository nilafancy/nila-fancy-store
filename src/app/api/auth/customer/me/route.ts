import { NextResponse } from "next/server";
import { requireCustomer } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { customerProfileUpdateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireCustomer();
  if (auth.error) return auth.error;
  const customer = await db.findCustomerById(auth.session.sub);
  if (!customer) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { password_hash: _, ...safe } = customer;
  void _;
  return NextResponse.json({ customer: safe });
}

export async function PATCH(req: Request) {
  const auth = await requireCustomer();
  if (auth.error) return auth.error;
  const body = await req.json();
  const parsed = customerProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }
  const updated = await db.updateCustomer(auth.session.sub, parsed.data);
  if (!updated) return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  const { password_hash: _, ...safe } = updated;
  void _;
  return NextResponse.json({ customer: safe });
}
