import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { ShopCatalogClient } from "@/components/storefront/shop-catalog-client";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; search?: string }>;
}) {
  const sp = await searchParams;
  const [products, categories] = await Promise.all([
    db.listProducts({ onlyActive: true }),
    db.listCategories(true),
  ]);

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94B7F]">
            NILA FANCY STORE
          </p>
          <h1 className="font-display mt-1 text-4xl font-semibold text-[#24181E]">
            All Products
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#75616B]">
            Explore our complete boutique collection of hair accessories, cosmetics, silver jewellery, bags, kids fancy items, and curated gifts.
          </p>
        </div>

        <ShopCatalogClient
          products={products}
          categories={categories}
          initialCategory={sp.category || "all"}
          initialSearch={sp.search || ""}
        />
      </div>
    </StorefrontShell>
  );
}
