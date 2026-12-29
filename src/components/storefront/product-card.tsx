"use client";

import React from "react";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/providers/cart-provider";
import { formatINR, getDiscountedPricePaise, getDiscountPercentBadge } from "@/lib/money";
import { transformCloudinaryUrl } from "@/lib/utils";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const { addItem, toggleWishlist, isWishlisted } = useCart();
  const primaryImage =
    product.images?.find((i) => i.is_primary)?.url ||
    product.images?.[0]?.url ||
    "/images/cat-hair-accessories.jpg";

  const sellingPaise = getDiscountedPricePaise(
    product.price_paise,
    product.discount_type,
    product.discount_value
  );
  const discountPct = getDiscountPercentBadge(
    product.price_paise,
    product.discount_type,
    product.discount_value
  );
  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock_qty <= 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4E7EB]/80 bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F0B4CA] hover:shadow-[0_14px_32px_-16px_rgba(217,75,127,0.28)]">
      <div className="relative aspect-square overflow-hidden bg-[#FFF8FA]">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={transformCloudinaryUrl(primaryImage, 600)}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {discountPct > 0 && (
            <span className="rounded-full bg-[#D94B7F] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white shadow-sm">
              {discountPct}% OFF
            </span>
          )}
          {outOfStock ? (
            <span className="rounded-full bg-[#24181E]/85 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Sold Out
            </span>
          ) : product.stock_qty <= product.min_stock_qty ? (
            <span className="rounded-full bg-amber-100/95 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
              Only {product.stock_qty} left
            </span>
          ) : null}
        </div>

        {/* Wishlist button */}
        <button
          type="button"
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          onClick={() => toggleWishlist(product.id)}
          className={`absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border bg-white/90 backdrop-blur-sm transition-all cursor-pointer ${
            wishlisted
              ? "border-[#D94B7F] text-[#D94B7F]"
              : "border-[#E4E7EB] text-[#75616B] hover:border-[#F0B4CA] hover:text-[#D94B7F]"
          }`}
        >
          <Heart className={`h-4 w-4 ${wishlisted ? "fill-[#D94B7F]" : ""}`} />
        </button>

        {/* Quick Add */}
        <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() =>
              addItem({
                productId: product.id,
                name: product.name,
                sku: product.sku,
                imageUrl: primaryImage,
                pricePaise: sellingPaise,
                originalPricePaise: product.price_paise,
                gstPercent: Number(product.gst_percent || 0),
                maxStock: product.stock_qty,
              })
            }
            className="flex h-9 w-full items-center justify-center gap-2 rounded-full bg-[#24181E]/90 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-[#D94B7F] disabled:opacity-50 cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {outOfStock ? "Out of Stock" : "Add to Bag"}
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        {product.category?.name && (
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9A8790]">
            {product.category.name}
          </p>
        )}
        <Link
          href={`/products/${product.slug}`}
          className="line-clamp-2 text-sm font-semibold leading-snug text-[#24181E] transition-colors hover:text-[#D94B7F]"
        >
          {product.name}
        </Link>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div className="min-w-0 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="text-sm font-bold tabular-nums text-[#24181E] sm:text-base">
              {formatINR(sellingPaise)}
            </span>
            {sellingPaise < product.price_paise && (
              <span className="text-[11px] tabular-nums text-[#9A8790] line-through sm:text-xs">
                {formatINR(product.price_paise)}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() =>
              addItem({
                productId: product.id,
                name: product.name,
                sku: product.sku,
                imageUrl: primaryImage,
                pricePaise: sellingPaise,
                originalPricePaise: product.price_paise,
                gstPercent: Number(product.gst_percent || 0),
                maxStock: product.stock_qty,
              })
            }
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#F0B4CA] bg-[#FCEEF3] text-[#9E2A55] transition hover:bg-[#D94B7F] hover:text-white disabled:opacity-40 sm:hidden"
            aria-label="Add to bag"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
