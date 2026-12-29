import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function GET() {
  const auth = await requireAdmin(["super_admin", "manager"]);
  if (auth.error) return auth.error;
  const logs = await db.getAuditLogs(200);
  return NextResponse.json({ logs });
}
