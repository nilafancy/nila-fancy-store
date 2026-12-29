import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security";
import { productUpdateSchema } from "@/lib/validation";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const product = await db.getProductById(id);
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
  const isSuperAdmin = auth.session.adminRole === "super_admin";
  return NextResponse.json({
    product: isSuperAdmin ? product : { ...product, purchase_price_paise: 0 },
  });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const body = await req.json();
    const parsed = productUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid update" }, { status: 400 });
    }
    const { images, variants, ...rest } = parsed.data;
    const product = await db.updateProduct(id, {
      ...rest,
      ...(images !== undefined
        ? {
            images: images.map((img) => ({
              url: img.url,
              public_id: img.public_id ?? null,
              alt_text: img.alt_text ?? null,
              is_primary: img.is_primary,
            })),
          }
        : {}),
      ...(variants !== undefined
        ? {
            variants: variants.map((v) => ({
              id: v.id,
              name: v.name,
              sku: v.sku ?? null,
              barcode: v.barcode ?? null,
              price_paise: v.price_paise ?? null,
              stock_qty: v.stock_qty,
              attributes: v.attributes || {},
              is_active: v.is_active ?? true,
            })),
          }
        : {}),
    });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    await db.logAudit({
      actor_type: "admin",
      actor_id: auth.session.sub,
      actor_name: auth.session.username || auth.session.name,
      action: "PRODUCT_UPDATED",
      entity_type: "products",
      entity_id: id,
      details: { name: product.name, sku: product.sku },
      ip_address: getClientIp(req),
    });
    return NextResponse.json({ product });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update product" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const ok = await db.archiveProduct(id);
  if (!ok) return NextResponse.json({ error: "Product not found" }, { status: 404 });
  await db.logAudit({
    actor_type: "admin",
    actor_id: auth.session.sub,
    actor_name: auth.session.username || auth.session.name,
    action: "PRODUCT_ARCHIVED",
    entity_type: "products",
    entity_id: id,
    details: {},
    ip_address: getClientIp(req),
  });
  return NextResponse.json({ archived: true });
}
