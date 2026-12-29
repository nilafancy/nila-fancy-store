import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { ProductDetailClient } from "@/components/storefront/product-detail-client";
import { ProductCard } from "@/components/storefront/product-card";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await db.getProductBySlug(slug);
  if (!product) notFound();

  const related = (
    await db.listProducts({ onlyActive: true, categoryId: product.category_id || undefined })
  )
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ProductDetailClient product={product} />

        {related.length > 0 && (
          <section className="mt-20 border-t border-[#E4E7EB] pt-14">
            <h2 className="font-display mb-8 text-3xl font-semibold text-[#24181E]">
              You May Also Love
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </StorefrontShell>
  );
}
