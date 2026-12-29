import { NextResponse } from "next/server";
import { requireCustomer } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function GET() {
  const auth = await requireCustomer();
  if (auth.error) return auth.error;
  const orders = await db.listOrders({ customerId: auth.session.sub });
  return NextResponse.json({ orders });
}
