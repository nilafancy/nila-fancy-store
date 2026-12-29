import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { searchParams } = new URL(req.url);
  const isSuperAdmin = auth.session.adminRole === "super_admin";
  const channel = searchParams.get("channel");
  const orders = await db.listOrders({
    channel: isSuperAdmin
      ? channel === "online" || channel === "pos"
        ? channel
        : undefined
      : "pos",
    status: searchParams.get("status") || undefined,
    search: searchParams.get("search") || undefined,
  });
  return NextResponse.json({ orders });
}
