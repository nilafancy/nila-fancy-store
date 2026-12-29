"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, Minus, Plus, ShieldCheck, ShoppingBag, Truck, Check } from "lucide-react";
import { useCart } from "@/components/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatINR, getDiscountedPricePaise, getDiscountPercentBadge } from "@/lib/money";
import { transformCloudinaryUrl } from "@/lib/utils";
import type { Product } from "@/lib/types";

export function ProductDetailClient({ product }: { product: Product }) {
  const { addItem, toggleWishlist, isWishlisted } = useCart();
  const images = product.images?.length
    ? product.images
    : [{ id: "fallback", url: "/images/cat-hair-accessories.jpg", alt_text: product.name, sort_order: 0, is_primary: true, product_id: product.id, created_at: "" }];

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product.variants?.[0]?.id || null
  );
  const [qty, setQty] = useState(1);

  const activeVariant = product.variants?.find((v) => v.id === selectedVariantId) || null;
  const basePrice = activeVariant?.price_paise ?? product.price_paise;
  const sellingPaise = getDiscountedPricePaise(basePrice, product.discount_type, product.discount_value);
  const discountPct = getDiscountPercentBadge(basePrice, product.discount_type, product.discount_value);
  const availableStock = activeVariant ? Math.min(product.stock_qty, activeVariant.stock_qty) : product.stock_qty;
  const wishlisted = isWishlisted(product.id);

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
      {/* Gallery */}
      <div className="space-y-4">
        <div className="relative aspect-square overflow-hidden rounded-3xl border border-[#E4E7EB] bg-[#FFF8FA]">
          <img
            src={transformCloudinaryUrl(images[activeImgIdx]?.url || images[0].url, 1000)}
            alt={images[activeImgIdx]?.alt_text || product.name}
            className="h-full w-full object-cover"
          />
          {discountPct > 0 && (
            <span className="absolute top-4 left-4 rounded-full bg-[#D94B7F] px-3 py-1 text-xs font-bold text-white shadow">
              Save {discountPct}%
            </span>
          )}
        </div>
        {images.length > 1 && (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {images.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImgIdx(idx)}
                className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition cursor-pointer ${
                  idx === activeImgIdx ? "border-[#D94B7F]" : "border-[#E4E7EB] opacity-75 hover:opacity-100"
                }`}
              >
                <img src={transformCloudinaryUrl(img.url, 240)} alt={img.alt_text || ""} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {product.category && (
            <Link
              href={`/categories/${product.category.slug}`}
              className="font-semibold uppercase tracking-[0.16em] text-[#D94B7F] hover:underline"
            >
              {product.category.name}
            </Link>
          )}
          <span className="text-[#CFD5DC]">•</span>
          <span className="text-[#75616B]">SKU: {activeVariant?.sku || product.sku}</span>
        </div>

        <h1 className="font-display mt-3 text-3xl font-semibold text-[#24181E] sm:text-4xl lg:text-[42px]">
          {product.name}
        </h1>

        <div className="mt-4 flex items-baseline gap-3">
          <span className="text-3xl font-bold tabular-nums text-[#24181E]">
            {formatINR(sellingPaise)}
          </span>
          {sellingPaise < basePrice && (
            <span className="text-lg tabular-nums text-[#9A8790] line-through">
              {formatINR(basePrice)}
            </span>
          )}
          <span className="text-xs text-[#75616B]">Inclusive of {product.gst_percent}% GST</span>
        </div>

        <div className="mt-4">
          {availableStock > 0 ? (
            <Badge tone={availableStock <= product.min_stock_qty ? "warning" : "success"}>
              <Check className="mr-1 h-3 w-3" />
              {availableStock <= product.min_stock_qty
                ? `Low Stock — Only ${availableStock} left`
                : `In Stock (${availableStock} available)`}
            </Badge>
          ) : (
            <Badge tone="danger">Currently Out of Stock</Badge>
          )}
        </div>

        <p className="mt-6 text-sm leading-relaxed text-[#4A3740]">
          {product.description || product.short_description}
        </p>

        {/* Variants */}
        {product.variants && product.variants.length > 0 && (
          <div className="mt-6">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#4A3740]">
              Select Option
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setSelectedVariantId(v.id);
                    setQty(1);
                  }}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                    selectedVariantId === v.id
                      ? "border-[#D94B7F] bg-[#FCEEF3] text-[#9E2A55]"
                      : "border-[#CFD5DC] bg-white text-[#4A3740] hover:border-[#D94B7F]"
                  }`}
                >
                  {v.name} {v.stock_qty <= 0 ? "(Out)" : ""}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quantity + CTA */}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <div className="inline-flex h-12 items-center rounded-full border border-[#CFD5DC] bg-white px-2">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#4A3740] hover:bg-[#FCEEF3] cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center text-sm font-bold tabular-nums">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(availableStock || 1, q + 1))}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#4A3740] hover:bg-[#FCEEF3] cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <Button
            size="lg"
            disabled={availableStock <= 0}
            className="flex-1 min-w-[200px]"
            onClick={() =>
              addItem(
                {
                  productId: product.id,
                  variantId: activeVariant?.id || null,
                  variantName: activeVariant?.name || null,
                  name: product.name,
                  sku: activeVariant?.sku || product.sku,
                  imageUrl: images[0].url,
                  pricePaise: sellingPaise,
                  originalPricePaise: basePrice,
                  gstPercent: Number(product.gst_percent || 0),
                  maxStock: availableStock,
                },
                qty
              )
            }
          >
            <ShoppingBag className="h-4 w-4" />
            {availableStock > 0 ? "Add to Shopping Bag" : "Out of Stock"}
          </Button>

          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label="Wishlist"
            className={`flex h-12 w-12 items-center justify-center rounded-full border transition cursor-pointer ${
              wishlisted
                ? "border-[#D94B7F] bg-[#FCEEF3] text-[#D94B7F]"
                : "border-[#CFD5DC] text-[#75616B] hover:border-[#D94B7F] hover:text-[#D94B7F]"
            }`}
          >
            <Heart className={`h-5 w-5 ${wishlisted ? "fill-[#D94B7F]" : ""}`} />
          </button>
        </div>

        <div className="mt-8 space-y-3 rounded-2xl border border-[#F0B4CA]/50 bg-[#FFF8FA] p-5 text-xs text-[#4A3740]">
          <div className="flex items-center gap-3">
            <Truck className="h-4 w-4 text-[#D94B7F]" />
            <span>Free standard delivery on orders above ₹999 • Store pickup available.</span>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-4 w-4 text-[#D94B7F]" />
            <span>Secure UPI QR payment verification, Cash on Delivery &amp; 7-day easy exchange.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
