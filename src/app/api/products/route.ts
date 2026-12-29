import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const categorySlug = searchParams.get("category") || undefined;
  const search = searchParams.get("search") || undefined;
  const featured = searchParams.get("featured") === "true";
  const sort = (searchParams.get("sort") || "newest") as "newest" | "price_asc" | "price_desc" | "name";

  const products = await db.listProducts({
    onlyActive: true,
    categorySlug,
    search,
    featured,
    sort,
  });
  return NextResponse.json({ products });
}
