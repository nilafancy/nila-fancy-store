import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { categorySchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const categories = await db.listCategories(false);
  return NextResponse.json({ categories });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin", "manager"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid category" }, { status: 400 });
    }
    const category = await db.createCategory({
      name: parsed.data.name,
      slug: parsed.data.slug || slugify(parsed.data.name),
      description: parsed.data.description ?? null,
      image_url: parsed.data.image_url ?? null,
      image_public_id: parsed.data.image_public_id ?? null,
      sort_order: parsed.data.sort_order,
      is_active: parsed.data.is_active,
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create category" },
      { status: 400 }
    );
  }
}
