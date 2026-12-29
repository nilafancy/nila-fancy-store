"use client";

import React from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { useCart } from "@/components/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/money";

export function CartClient({
  deliveryChargePaise,
  freeThresholdPaise,
}: {
  deliveryChargePaise: number;
  freeThresholdPaise: number;
}) {
  const { items, subtotalPaise, updateQty, removeItem, clearCart } = useCart();

  const qualifiesFree = subtotalPaise >= freeThresholdPaise;
  const delivery = items.length === 0 || qualifiesFree ? 0 : deliveryChargePaise;
  const grandTotal = subtotalPaise + delivery;

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[#CFD5DC] bg-[#FFF8FA] py-20 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FCEEF3] text-[#D94B7F]">
          <ShoppingBag className="h-6 w-6" />
        </div>
        <h2 className="font-display text-3xl text-[#24181E]">Your shopping bag is empty</h2>
        <p className="mt-2 text-sm text-[#75616B]">Discover something radiant from our boutique collection.</p>
        <div className="mt-6">
          <Link href="/shop">
            <Button size="lg">Continue Shopping</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-[#4A3740]">{items.length} item(s) in bag</p>
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
          >
            Clear bag
          </button>
        </div>

        {items.map((item) => (
          <div
            key={`${item.productId}-${item.variantId || "base"}`}
            className="flex gap-4 rounded-2xl border border-[#E4E7EB] bg-white p-4 sm:items-center"
          >
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-20 w-20 shrink-0 rounded-xl bg-[#FFF8FA] object-cover sm:h-24 sm:w-24"
            />
            <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#24181E]">{item.name}</h3>
                {item.variantName && <p className="text-xs text-[#75616B]">Option: {item.variantName}</p>}
                <p className="text-xs text-[#9A8790]">SKU: {item.sku}</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-sm font-bold tabular-nums text-[#24181E]">
                    {formatINR(item.pricePaise)}
                  </span>
                  {item.originalPricePaise > item.pricePaise && (
                    <span className="text-xs tabular-nums text-[#9A8790] line-through">
                      {formatINR(item.originalPricePaise)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="inline-flex items-center rounded-full border border-[#CFD5DC]">
                  <button
                    type="button"
                    onClick={() => updateQty(item.productId, item.variantId, item.quantity - 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#FCEEF3] cursor-pointer"
                    aria-label="Decrease"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-8 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQty(item.productId, item.variantId, item.quantity + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#FCEEF3] cursor-pointer"
                    aria-label="Increase"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                <div className="text-right min-w-[72px]">
                  <p className="text-sm font-bold tabular-nums text-[#24181E]">
                    {formatINR(item.pricePaise * item.quantity)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(item.productId, item.variantId)}
                  className="text-[#9A8790] transition hover:text-rose-600 cursor-pointer"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary */}
      <aside className="h-fit rounded-3xl border border-[#F0B4CA]/60 bg-[#FFF8FA] p-6">
        <h2 className="font-display text-2xl font-semibold text-[#24181E]">Order Summary</h2>
        {!qualifiesFree && (
          <p className="mt-2 rounded-xl bg-[#FCEEF3] px-3 py-2 text-xs text-[#9E2A55]">
            Add {formatINR(freeThresholdPaise - subtotalPaise)} more for FREE shipping!
          </p>
        )}
        <div className="mt-5 space-y-3 border-b border-[#F0B4CA]/40 pb-5 text-sm">
          <div className="flex justify-between">
            <span className="text-[#75616B]">Subtotal</span>
            <span className="font-semibold tabular-nums">{formatINR(subtotalPaise)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#75616B]">Delivery Charge</span>
            <span className="font-semibold tabular-nums">
              {delivery === 0 ? <span className="text-emerald-700">FREE</span> : formatINR(delivery)}
            </span>
          </div>
        </div>
        <div className="mt-4 flex justify-between text-base font-bold text-[#24181E]">
          <span>Estimated Total</span>
          <span className="tabular-nums text-[#9E2A55]">{formatINR(grandTotal)}</span>
        </div>
        <p className="mt-1 text-[11px] text-[#75616B]">Inclusive of applicable GST. Taxes calculated on invoice.</p>

        <Link href="/checkout" className="mt-6 block">
          <Button size="lg" className="w-full">
            Proceed to Checkout <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
        <Link href="/shop" className="mt-3 block text-center text-xs font-medium text-[#75616B] hover:text-[#D94B7F]">
          Continue shopping
        </Link>
      </aside>
    </div>
  );
}
