import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/security";
import type { AdminRole } from "@/lib/types";

export async function GET() {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  const users = await db.listAdmins();
  return NextResponse.json({ users });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const username = String(body.username || "").trim();
    const password = String(body.password || "");
    const full_name = String(body.full_name || "Staff Member").trim();
    const role = (body.role || "staff") as AdminRole;
    if (username.length < 3 || password.length < 4) {
      return NextResponse.json({ error: "Username (3+ chars) and password (4+ chars) required." }, { status: 400 });
    }
    const created = await db.createAdmin({
      username,
      password_hash: hashPassword(password),
      full_name,
      email: body.email ? String(body.email).trim() : null,
      role: ["super_admin", "manager", "cashier", "staff"].includes(role) ? role : "staff",
      is_active: true,
    });
    return NextResponse.json(
      {
        user: {
          id: created.id,
          username: created.username,
          full_name: created.full_name,
          email: created.email,
          role: created.role,
          is_active: created.is_active,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 400 });
  }
}
