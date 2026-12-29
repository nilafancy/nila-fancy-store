"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { toast } from "sonner";

export interface CartItem {
  productId: string;
  variantId?: string | null;
  variantName?: string | null;
  name: string;
  sku: string;
  imageUrl: string;
  pricePaise: number;
  originalPricePaise: number;
  gstPercent: number;
  quantity: number;
  maxStock: number;
}

interface CartContextValue {
  items: CartItem[];
  wishlistIds: string[];
  totalItems: number;
  subtotalPaise: number;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQty: (productId: string, variantId: string | null | undefined, qty: number) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
}

const CartContext = createContext<CartContextValue | null>(null);
const CART_KEY = "nila_cart_v1";
const WISH_KEY = "nila_wishlist_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) setItems(JSON.parse(savedCart));
      const savedWish = localStorage.getItem(WISH_KEY);
      if (savedWish) setWishlistIds(JSON.parse(savedWish));
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
    // Sync wishlist with server if customer is signed in
    fetch("/api/customer/wishlist")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.productIds && Array.isArray(data.productIds)) {
          setWishlistIds(data.productIds);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {}
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISH_KEY, JSON.stringify(wishlistIds));
    } catch {}
  }, [wishlistIds, hydrated]);

  const addItem = useCallback((item: Omit<CartItem, "quantity">, qty = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === item.productId && (i.variantId || null) === (item.variantId || null)
      );
      if (idx >= 0) {
        const nextQty = Math.min(item.maxStock, prev[idx].quantity + qty);
        if (nextQty === prev[idx].quantity) {
          toast.warning(`Maximum available stock (${item.maxStock}) reached.`);
          return prev;
        }
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: nextQty, maxStock: item.maxStock };
        toast.success(`Updated ${item.name} in your bag`);
        return copy;
      }
      if (item.maxStock <= 0) {
        toast.error("This item is currently out of stock.");
        return prev;
      }
      toast.success(`Added ${item.name} to your bag`);
      return [...prev, { ...item, quantity: Math.min(item.maxStock, qty) }];
    });
  }, []);

  const updateQty = useCallback((productId: string, variantId: string | null | undefined, qty: number) => {
    setItems((prev) => {
      if (qty <= 0) {
        return prev.filter(
          (i) => !(i.productId === productId && (i.variantId || null) === (variantId || null))
        );
      }
      return prev.map((i) =>
        i.productId === productId && (i.variantId || null) === (variantId || null)
          ? { ...i, quantity: Math.min(i.maxStock, qty) }
          : i
      );
    });
  }, []);

  const removeItem = useCallback((productId: string, variantId?: string | null) => {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && (i.variantId || null) === (variantId || null))
      )
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      toast.success(exists ? "Removed from wishlist" : "Saved to wishlist");
      return next;
    });
    // Best-effort sync to DB if signed in
    fetch("/api/customer/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    }).catch(() => {});
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const totalItems = items.reduce((s, i) => s + i.quantity, 0);
  const subtotalPaise = items.reduce((s, i) => s + i.pricePaise * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        wishlistIds,
        totalItems,
        subtotalPaise,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        toggleWishlist,
        isWishlisted,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
