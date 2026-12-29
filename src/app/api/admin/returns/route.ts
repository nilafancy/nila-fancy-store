import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { returnSchema } from "@/lib/validation";
import { getClientIp } from "@/lib/security";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const returns = await db.listReturns();
  return NextResponse.json({ returns });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin", "manager", "cashier"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const parsed = returnSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid return data" }, { status: 400 });
    }
    const record = await db.createReturn({ ...parsed.data, adminId: auth.session.sub });
    await db.logAudit({
      actor_type: "admin",
      actor_id: auth.session.sub,
      actor_name: auth.session.username || auth.session.name,
      action: "RETURN_PROCESSED",
      entity_type: "returns",
      entity_id: record.id,
      details: { return_number: record.return_number, refund_amount_paise: record.refund_amount_paise },
      ip_address: getClientIp(req),
    });
    return NextResponse.json({ returnRecord: record }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process return" },
      { status: 400 }
    );
  }
}
