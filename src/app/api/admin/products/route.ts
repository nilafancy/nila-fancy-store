import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security";
import { productSchema } from "@/lib/validation";

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { searchParams } = new URL(req.url);
  const products = await db.listProducts({
    includeArchived: searchParams.get("archived") === "true",
    search: searchParams.get("search") || undefined,
    categorySlug: searchParams.get("category") || undefined,
    lowStock: searchParams.get("lowStock") === "true",
  });
  const isSuperAdmin = auth.session.adminRole === "super_admin";
  return NextResponse.json({
    products: isSuperAdmin
      ? products
      : products.map((p) => ({ ...p, purchase_price_paise: 0 })),
  });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid product data" }, { status: 400 });
    }
    const product = await db.createProduct({ ...parsed.data, adminId: auth.session.sub });
    await db.logAudit({
      actor_type: "admin",
      actor_id: auth.session.sub,
      actor_name: auth.session.username || auth.session.name,
      action: "PRODUCT_CREATED",
      entity_type: "products",
      entity_id: product.id,
      details: { name: product.name, sku: product.sku, price_paise: product.price_paise },
      ip_address: getClientIp(req),
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create product" },
      { status: 400 }
    );
  }
}
