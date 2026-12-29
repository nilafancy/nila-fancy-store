"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  ShieldCheck,
} from "lucide-react";
import { useCart } from "@/components/providers/cart-provider";
import type { StoreSettings, WebsiteContentMap } from "@/lib/types";

export function StoreHeader({
  settings,
  content,
}: {
  settings: StoreSettings;
  content: WebsiteContentMap;
}) {
  const { totalItems, wishlistIds } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const links = content.navigation?.links?.length
    ? content.navigation.links
    : [
        { label: "Home", href: "/" },
        { label: "Shop", href: "/shop" },
        { label: "Categories", href: "/categories" },
        { label: "Track Order", href: "/track-order" },
        { label: "About", href: "/about" },
        { label: "Contact", href: "/contact" },
      ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#F0B4CA]/40 bg-white/95 backdrop-blur-md">
      {content.announcement?.enabled && content.announcement?.text && (
        <div className="bg-gradient-to-r from-[#9E2A55] via-[#D94B7F] to-[#9E2A55] px-4 py-1.5 text-center text-[11px] font-medium tracking-wider text-white sm:text-xs">
          {content.announcement.text}
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-[72px] lg:px-8">
        {/* Left: Mobile toggle + Logo */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E4E7EB] text-[#4A3740] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src={settings.logo_url || "/images/nila-logo.png"}
              alt={settings.store_name}
              className="h-11 w-11 rounded-full object-contain shadow-sm ring-1 ring-[#F0B4CA]/60 sm:h-12 sm:w-12"
            />
            <div className="hidden flex-col leading-none sm:flex">
              <span className="font-display text-lg font-bold tracking-[0.06em] text-[#9E2A55]">
                {settings.store_name}
              </span>
              <span className="mt-0.5 text-[10px] font-medium tracking-[0.16em] text-[#75616B]">
                {settings.tagline || "Shop • Shine • Smile"}
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Navigation Links */}
        <nav className="hidden items-center gap-7 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-sm font-medium text-[#4A3740] transition-colors hover:text-[#D94B7F]"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            aria-label="Search products"
            onClick={() => setSearchOpen(!searchOpen)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#4A3740] transition-colors hover:bg-[#FCEEF3] hover:text-[#9E2A55]"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          <Link
            href="/account?tab=wishlist"
            aria-label="Wishlist"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-[#4A3740] transition-colors hover:bg-[#FCEEF3] hover:text-[#9E2A55]"
          >
            <Heart className="h-[18px] w-[18px]" />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E37BA4] px-1 text-[10px] font-bold text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/account"
            aria-label="My Account"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#4A3740] transition-colors hover:bg-[#FCEEF3] hover:text-[#9E2A55]"
          >
            <User className="h-[18px] w-[18px]" />
          </Link>

          <Link
            href="/cart"
            aria-label="Shopping Bag"
            className="relative inline-flex h-9 items-center gap-1.5 rounded-full border border-[#F0B4CA]/70 bg-[#FCEEF3] px-3 text-xs font-semibold text-[#9E2A55] transition-colors hover:bg-[#F8D8E4]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="tabular-nums">{totalItems}</span>
          </Link>

          <Link
            href="/admin"
            title="Admin & POS"
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#E4E7EB] text-[#7E8894] transition-colors hover:border-[#D94B7F] hover:text-[#D94B7F] sm:inline-flex"
          >
            <ShieldCheck className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#F8D8E4] bg-[#FFF8FA] px-4 py-3">
          <form onSubmit={handleSearch} className="mx-auto flex max-w-2xl items-center gap-2">
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hair clips, silver jhumkas, lip gloss, pearl bags, gifts..."
              className="h-10 flex-1 rounded-full border border-[#CFD5DC] bg-white px-4 text-sm focus:border-[#D94B7F] focus:outline-none focus:ring-2 focus:ring-[#D94B7F]/20"
            />
            <button
              type="submit"
              className="h-10 rounded-full bg-[#D94B7F] px-5 text-sm font-medium text-white hover:bg-[#BF3668]"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#F8D8E4] bg-white px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#4A3740] hover:bg-[#FCEEF3] hover:text-[#9E2A55]"
              >
                {l.label}
              </Link>
            ))}
            <div className="my-2 border-t border-[#E4E7EB]" />
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#4A3740] hover:bg-[#FCEEF3]"
            >
              Customer Login / Register
            </Link>
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#9E2A55] hover:bg-[#FCEEF3]"
            >
              Admin &amp; Retail POS
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
