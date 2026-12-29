import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { supplierSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  const suppliers = await db.listSuppliers();
  return NextResponse.json({ suppliers });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  const body = await req.json();
  const parsed = supplierSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid supplier" }, { status: 400 });
  }
  const supplier = await db.createSupplier({
    name: parsed.data.name,
    contact_person: parsed.data.contact_person ?? null,
    phone: parsed.data.phone ?? null,
    email: parsed.data.email || null,
    address: parsed.data.address ?? null,
    gst_number: parsed.data.gst_number ?? null,
    notes: parsed.data.notes ?? null,
    is_active: parsed.data.is_active,
  });
  return NextResponse.json({ supplier }, { status: 201 });
}
