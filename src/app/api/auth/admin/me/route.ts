import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getClientIp, hashPassword, setAdminSessionCookie, verifyPassword } from "@/lib/security";
import { adminCredentialsUpdateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const admin = await db.findAdminById(auth.session.sub);
  if (!admin) return NextResponse.json({ error: "Account not found" }, { status: 404 });
  return NextResponse.json({
    admin: {
      id: admin.id,
      username: admin.username,
      full_name: admin.full_name,
      email: admin.email,
      role: admin.role,
      last_login_at: admin.last_login_at,
    },
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const parsed = adminCredentialsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    const admin = await db.findAdminById(auth.session.sub);
    if (!admin) return NextResponse.json({ error: "Admin not found" }, { status: 404 });

    if (!verifyPassword(parsed.data.currentPassword, admin.password_hash)) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }

    const patch: Record<string, unknown> = {};
    if (parsed.data.newUsername) patch.username = parsed.data.newUsername;
    if (parsed.data.newPassword) patch.password_hash = hashPassword(parsed.data.newPassword);
    if (parsed.data.fullName) patch.full_name = parsed.data.fullName;
    if (parsed.data.email !== undefined) patch.email = parsed.data.email || null;

    const updated = await db.updateAdmin(admin.id, patch);
    if (!updated) return NextResponse.json({ error: "Update failed" }, { status: 500 });

    await setAdminSessionCookie({
      id: updated.id,
      username: updated.username,
      fullName: updated.full_name,
      role: updated.role,
      email: updated.email,
    });
    await db.logAudit({
      actor_type: "admin",
      actor_id: updated.id,
      actor_name: updated.username,
      action: "ADMIN_CREDENTIALS_UPDATED",
      entity_type: "admin_profiles",
      entity_id: updated.id,
      details: { usernameChanged: Boolean(parsed.data.newUsername), passwordChanged: Boolean(parsed.data.newPassword) },
      ip_address: getClientIp(req),
    });

    return NextResponse.json({
      admin: {
        id: updated.id,
        username: updated.username,
        full_name: updated.full_name,
        email: updated.email,
        role: updated.role,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update credentials" },
      { status: 400 }
    );
  }
}
