import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getClientIp, setAdminSessionCookie, verifyPassword } from "@/lib/security";
import { loginSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }

    const { username, password } = parsed.data;
    const ip = getClientIp(req);
    const rateKey = `admin:${ip}:${username.toLowerCase()}`;
    const rate = await db.checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many failed attempts. Try again in ${Math.ceil(rate.retryAfterSec / 60)} minute(s).` },
        { status: 429 }
      );
    }

    const admin = await db.findAdminByUsername(username);
    if (!admin || !admin.is_active || !verifyPassword(password, admin.password_hash)) {
      await db.recordLoginFailure(rateKey);
      await db.logAudit({
        actor_type: "system",
        actor_id: null,
        actor_name: username,
        action: "ADMIN_LOGIN_FAILED",
        entity_type: "admin_profiles",
        entity_id: null,
        details: { username },
        ip_address: ip,
      });
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }

    await db.clearLoginAttempts(rateKey);
    await db.updateAdmin(admin.id, { last_login_at: new Date().toISOString() });
    await setAdminSessionCookie({
      id: admin.id,
      username: admin.username,
      fullName: admin.full_name,
      role: admin.role,
      email: admin.email,
    });
    await db.logAudit({
      actor_type: "admin",
      actor_id: admin.id,
      actor_name: admin.username,
      action: "ADMIN_LOGIN",
      entity_type: "admin_profiles",
      entity_id: admin.id,
      details: { role: admin.role },
      ip_address: ip,
    });

    return NextResponse.json({
      admin: {
        id: admin.id,
        username: admin.username,
        full_name: admin.full_name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    console.error("Admin login error:", err);
    return NextResponse.json({ error: "Login failed. Please try again." }, { status: 500 });
  }
}
