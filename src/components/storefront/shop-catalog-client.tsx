"use client";

import React, { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { ProductCard } from "./product-card";
import { Input, Select } from "@/components/ui/input";
import type { Category, Product } from "@/lib/types";
import { getDiscountedPricePaise } from "@/lib/money";

export function ShopCatalogClient({
  products,
  categories,
  initialCategory = "all",
  initialSearch = "",
}: {
  products: Product[];
  categories: Category[];
  initialCategory?: string;
  initialSearch?: string;
}) {
  const [selectedCat, setSelectedCat] = useState(initialCategory);
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState<"newest" | "price_asc" | "price_desc" | "name">("newest");

  const filtered = useMemo(() => {
    let list = products.slice();
    if (selectedCat && selectedCat !== "all") {
      list = list.filter((p) => p.category?.slug === selectedCat);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.short_description && p.short_description.toLowerCase().includes(q)) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (sort === "price_asc") {
      list.sort(
        (a, b) =>
          getDiscountedPricePaise(a.price_paise, a.discount_type, a.discount_value) -
          getDiscountedPricePaise(b.price_paise, b.discount_type, b.discount_value)
      );
    } else if (sort === "price_desc") {
      list.sort(
        (a, b) =>
          getDiscountedPricePaise(b.price_paise, b.discount_type, b.discount_value) -
          getDiscountedPricePaise(a.price_paise, a.discount_type, a.discount_value)
      );
    } else if (sort === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [products, selectedCat, search, sort]);

  return (
    <div className="space-y-8">
      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedCat("all")}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            selectedCat === "all"
              ? "bg-[#D94B7F] text-white shadow-sm"
              : "border border-[#CFD5DC] bg-white text-[#4A3740] hover:border-[#D94B7F]"
          }`}
        >
          All Products
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCat(cat.slug)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              selectedCat === cat.slug
                ? "bg-[#D94B7F] text-white shadow-sm"
                : "border border-[#CFD5DC] bg-white text-[#4A3740] hover:border-[#D94B7F]"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Search & Sort Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E7EB] bg-[#FFF8FA] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A8790]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products, SKU, style..."
            className="pl-10"
          />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-[#75616B] whitespace-nowrap">
            {filtered.length} item{filtered.length === 1 ? "" : "s"}
          </span>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#9A8790]" />
            <Select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="w-44"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </Select>
          </div>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CFD5DC] bg-[#FFF8FA] py-20 text-center">
          <p className="font-display text-2xl text-[#24181E]">No matching treasures found</p>
          <p className="mt-1 text-sm text-[#75616B]">Try clearing filters or searching a different keyword.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
