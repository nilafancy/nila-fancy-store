import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const isSuperAdmin = auth.session.adminRole === "super_admin";
  const [products, movements, suppliers, purchases] = await Promise.all([
    db.listProducts(),
    db.listInventoryMovements(isSuperAdmin ? 250 : 100),
    isSuperAdmin ? db.listSuppliers() : Promise.resolve([]),
    isSuperAdmin ? db.listPurchases() : Promise.resolve([]),
  ]);
  const lowStock = products.filter((p) => p.stock_qty <= p.min_stock_qty);
  const totalValuePaise = isSuperAdmin
    ? products.reduce((s, p) => s + p.purchase_price_paise * p.stock_qty, 0)
    : 0;
  const safeProducts = isSuperAdmin
    ? products
    : products.map((p) => ({ ...p, purchase_price_paise: 0 }));
  return NextResponse.json({
    products: safeProducts,
    lowStock: isSuperAdmin ? lowStock : lowStock.map((p) => ({ ...p, purchase_price_paise: 0 })),
    totalValuePaise,
    movements,
    suppliers,
    purchases,
    canEdit: isSuperAdmin,
  });
}
