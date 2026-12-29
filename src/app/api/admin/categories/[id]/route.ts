import { z } from "zod";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

const categoryUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(400).optional().nullable(),
  image_url: z.string().max(500).optional().nullable(),
  image_public_id: z.string().max(200).optional().nullable(),
  sort_order: z.number().int().min(0).optional(),
  is_active: z.boolean().optional(),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(["super_admin", "manager"]);
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const body = await req.json();
  const parsed = categoryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid update" }, { status: 400 });
  }
  const category = await db.updateCategory(id, parsed.data);
  if (!category) return NextResponse.json({ error: "Category not found" }, { status: 404 });
  return NextResponse.json({ category });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(["super_admin", "manager"]);
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const ok = await db.deleteCategory(id);
  if (!ok) return NextResponse.json({ error: "Category not found" }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
