import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { ShopCatalogClient } from "@/components/storefront/shop-catalog-client";

export const dynamic = "force-dynamic";

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [category, categories, products] = await Promise.all([
    db.getCategoryBySlug(slug),
    db.listCategories(true),
    db.listProducts({ onlyActive: true }),
  ]);

  if (!category && slug !== "all") notFound();

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94B7F]">
            Collection
          </p>
          <h1 className="font-display mt-1 text-4xl font-semibold text-[#24181E]">
            {category?.name || "All Products"}
          </h1>
          {category?.description && (
            <p className="mt-2 max-w-2xl text-sm text-[#75616B]">{category.description}</p>
          )}
        </div>

        <ShopCatalogClient
          products={products}
          categories={categories}
          initialCategory={slug}
        />
      </div>
    </StorefrontShell>
  );
}
