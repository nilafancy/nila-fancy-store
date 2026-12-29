import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const [categories, products] = await Promise.all([
    db.listCategories(true),
    db.listProducts({ onlyActive: true }),
  ]);

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94B7F]">
            Browse Collections
          </p>
          <h1 className="font-display mt-1 text-4xl font-semibold text-[#24181E]">
            Categories
          </h1>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const count = products.filter((p) => p.category_id === cat.id).length;
            return (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="group overflow-hidden rounded-3xl border border-[#E4E7EB] bg-white transition-all hover:border-[#F0B4CA] hover:shadow-lg"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#FFF8FA]">
                  <img
                    src={cat.image_url || "/images/cat-hair-accessories.jpg"}
                    alt={cat.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex items-start justify-between gap-4 p-6">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#24181E] group-hover:text-[#D94B7F]">
                      {cat.name}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#75616B]">{cat.description}</p>
                    <p className="mt-2 text-xs font-semibold text-[#9E2A55]">
                      {count} product{count === 1 ? "" : "s"}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#F0B4CA] bg-[#FCEEF3] text-[#9E2A55] transition group-hover:bg-[#D94B7F] group-hover:text-white">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </StorefrontShell>
  );
}
