import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const [products, movements, suppliers, purchases] = await Promise.all([
    db.listProducts(),
    db.listInventoryMovements(250),
    db.listSuppliers(),
    db.listPurchases(),
  ]);
  const lowStock = products.filter((p) => p.stock_qty <= p.min_stock_qty);
  const totalValuePaise = products.reduce((s, p) => s + p.purchase_price_paise * p.stock_qty, 0);
  return NextResponse.json({
    products,
    lowStock,
    totalValuePaise,
    movements,
    suppliers,
    purchases,
  });
}
