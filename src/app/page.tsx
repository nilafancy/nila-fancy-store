import Link from "next/link";
import { ArrowRight, Gift, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { ProductCard } from "@/components/storefront/product-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [content, categories, featuredProducts, allProducts] = await Promise.all([
    db.getWebsiteContent(),
    db.listCategories(true),
    db.listProducts({ onlyActive: true, featured: true }),
    db.listProducts({ onlyActive: true }),
  ]);

  const showcaseProducts = featuredProducts.length ? featuredProducts.slice(0, 8) : allProducts.slice(0, 8);
  const hero = content.hero;
  const promo = content.promo;

  return (
    <StorefrontShell>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFF8FA] via-[#FCEEF3] to-[#F8D8E4]/65">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:px-12 lg:py-16">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#9E2A55]">
              {hero.eyebrow}
            </p>
            <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#24181E] sm:text-5xl lg:text-[52px]">
              {hero.title}
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#4A3740] sm:text-base">
              {hero.subtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={hero.ctaHref || "/shop"}>
                <Button size="lg">
                  {hero.ctaLabel || "Shop Collection"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href={hero.secondaryHref || "/categories"}>
                <Button size="lg" variant="outline" className="bg-white/90 backdrop-blur-sm">
                  {hero.secondaryLabel || "Explore Categories"}
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-[#F0B4CA]/80 bg-[#F9D7E2] shadow-[0_24px_60px_-24px_rgba(158,42,85,0.3)]">
              <img
                src={hero.bannerUrl || "/images/nila-brand-banner.jpg"}
                alt="NILA FANCY STORE — Shop • Shine • Smile"
                className="aspect-[3/2] h-auto w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="border-b border-[#E4E7EB]/70 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { icon: Sparkles, title: "Curated Elegance", desc: "Hand-inspected boutique quality" },
            { icon: Truck, title: "Fast Delivery", desc: "Free shipping above ₹999" },
            { icon: ShieldCheck, title: "Trusted Payments", desc: "UPI QR, COD & Store Pickup" },
            { icon: Gift, title: "Gift-Ready Packing", desc: "Signature blush & silver wraps" },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#F0B4CA]/60 bg-[#FCEEF3] text-[#9E2A55]">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#24181E] sm:text-sm">{title}</p>
                <p className="text-[11px] text-[#75616B] sm:text-xs">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Shop by Category */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94B7F]">
              Curated Edits
            </p>
            <h2 className="font-display mt-1 text-3xl font-semibold text-[#24181E] sm:text-4xl">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9E2A55] hover:underline"
          >
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="group flex flex-col items-center text-center"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-[#E4E7EB] bg-[#FFF8FA] transition-all duration-300 group-hover:border-[#D94B7F] group-hover:shadow-md">
                <img
                  src={cat.image_url || "/images/cat-hair-accessories.jpg"}
                  alt={cat.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-[#24181E] transition-colors group-hover:text-[#D94B7F]">
                {cat.name}
              </h3>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="bg-[#FFF8FA] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94B7F]">
                Signature Picks
              </p>
              <h2 className="font-display mt-1 text-3xl font-semibold text-[#24181E] sm:text-4xl">
                Featured Treasures
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9E2A55] hover:underline"
            >
              All Products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {showcaseProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Promo Banner */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-[#F0B4CA]/60 bg-[#F8F9FA]">
          <img
            src={promo.bannerUrl || "/images/promo-banner.jpg"}
            alt={promo.title}
            className="h-[360px] w-full object-cover object-left sm:h-[400px]"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-white/95 via-white/85 to-transparent sm:left-[30%]" />
          <div className="absolute inset-y-0 right-0 flex max-w-lg flex-col justify-center p-8 text-left sm:p-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9E2A55]">
              {promo.eyebrow}
            </p>
            <h2 className="font-display mt-2 text-3xl font-semibold leading-tight text-[#24181E] sm:text-4xl">
              {promo.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4A3740]">
              {promo.subtitle}
            </p>
            <div className="mt-6">
              <Link href={promo.ctaHref || "/categories/gift-items"}>
                <Button size="lg">
                  {promo.ctaLabel || "Shop Gift Items"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
