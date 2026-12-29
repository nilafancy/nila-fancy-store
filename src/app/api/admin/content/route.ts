import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import type { WebsiteContentMap } from "@/lib/types";
import { getClientIp } from "@/lib/security";

const VALID_KEYS = new Set<keyof WebsiteContentMap>([
  "hero",
  "promo",
  "announcement",
  "about",
  "footer",
  "navigation",
]);

export async function GET() {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  const content = await db.getWebsiteContent();
  return NextResponse.json({ content });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  const body = await req.json();
  const key = body.key as keyof WebsiteContentMap;
  if (!VALID_KEYS.has(key) || !body.content) {
    return NextResponse.json({ error: "Invalid content section key." }, { status: 400 });
  }
  const content = await db.updateWebsiteContentSection(key, body.content);
  await db.logAudit({
    actor_type: "admin",
    actor_id: auth.session.sub,
    actor_name: auth.session.username || auth.session.name,
    action: "CMS_CONTENT_UPDATED",
    entity_type: "website_content",
    entity_id: key,
    details: { key },
    ip_address: getClientIp(req),
  });
  return NextResponse.json({ content });
}
