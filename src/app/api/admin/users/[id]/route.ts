import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security";

export async function DELETE(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;

  const { id } = await ctx.params;
  if (!id) {
    return NextResponse.json({ error: "User ID is required." }, { status: 400 });
  }
  if (id === auth.session.sub) {
    return NextResponse.json(
      { error: "You cannot remove your own active Admin account." },
      { status: 400 }
    );
  }

  try {
    const target = await db.findAdminById(id);
    if (!target) {
      return NextResponse.json({ error: "Staff account not found." }, { status: 404 });
    }

    if (target.role === "super_admin" && target.is_active) {
      const allAdmins = await db.listAdmins();
      const activeSuperAdmins = allAdmins.filter(
        (u) => u.role === "super_admin" && u.is_active
      );
      if (activeSuperAdmins.length <= 1) {
        return NextResponse.json(
          { error: "Cannot remove the last active Super Admin account." },
          { status: 400 }
        );
      }
    }

    const deleted = await db.deleteAdmin(id);
    if (!deleted) {
      return NextResponse.json({ error: "Staff account not found." }, { status: 404 });
    }

    await db.logAudit({
      actor_type: "admin",
      actor_id: auth.session.sub,
      actor_name: auth.session.username || auth.session.name,
      action: "ADMIN_USER_REMOVED",
      entity_type: "admin_profiles",
      entity_id: id,
      details: {
        username: target.username,
        full_name: target.full_name,
        role: target.role,
      },
      ip_address: getClientIp(req),
    });

    return NextResponse.json({ deleted: true, id, username: target.username });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to remove staff account." },
      { status: 400 }
    );
  }
}
