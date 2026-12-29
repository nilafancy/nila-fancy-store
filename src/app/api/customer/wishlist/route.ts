import { NextResponse } from "next/server";
import { requireCustomer } from "@/lib/api-auth";
import { getCustomerSession } from "@/lib/security";
import { db } from "@/lib/db";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ productIds: [], authenticated: false });
  }
  const productIds = await db.getWishlistProductIds(session.sub);
  return NextResponse.json({ productIds, authenticated: true });
}

export async function POST(req: Request) {
  const auth = await requireCustomer();
  if (auth.error) return auth.error;
  const body = await req.json();
  const productId = typeof body.productId === "string" ? body.productId : "";
  if (!productId) return NextResponse.json({ error: "productId required" }, { status: 400 });
  const res = await db.toggleWishlist(auth.session.sub, productId);
  return NextResponse.json(res);
}
