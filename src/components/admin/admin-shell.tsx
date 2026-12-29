"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Boxes,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Palette,
  ScanBarcode,
  Settings,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { SessionPayload } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, adminOnly: true },
  { href: "/admin/pos", label: "Retail POS", icon: ScanBarcode, adminOnly: false },
  { href: "/admin/orders", label: "Orders & Payments", icon: ShoppingBag, adminOnly: true },
  { href: "/admin/products", label: "Products & Catalog", icon: Package, adminOnly: true },
  { href: "/admin/inventory", label: "Inventory & Purchases", staffLabel: "Stock Check", icon: Boxes, adminOnly: false },
  { href: "/admin/customers", label: "Customers", icon: Users, adminOnly: true },
  { href: "/admin/reports", label: "Reports & Export", icon: BarChart3, adminOnly: true },
  { href: "/admin/content", label: "Website CMS", icon: Palette, adminOnly: true },
  { href: "/admin/settings", label: "Settings & Security", icon: Settings, adminOnly: true },
];

export function AdminShell({
  session,
  storeName,
  children,
}: {
  session: SessionPayload;
  storeName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isSuperAdmin = session.adminRole === "super_admin";
  const visibleNav = NAV_ITEMS.filter((item) => isSuperAdmin || !item.adminOnly);

  const handleLogout = async () => {
    await fetch("/api/auth/admin/logout", { method: "POST" });
    toast.success("Signed out safely");
    router.push("/admin/login");
    router.refresh();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E4E7EB]">
      <div className="flex h-16 items-center justify-between border-b border-[#F0B4CA]/40 px-5">
        <Link href={isSuperAdmin ? "/admin" : "/admin/pos"} className="flex items-center gap-2.5 min-w-0">
          <img
            src="/images/nila-logo.png"
            alt={storeName}
            className="h-10 w-10 shrink-0 rounded-full object-contain ring-1 ring-[#F0B4CA]/60"
          />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-xs font-bold tracking-wider text-[#9E2A55]">{storeName}</p>
            <p className="text-[9px] font-medium tracking-[0.14em] text-[#75616B]">
              {isSuperAdmin ? "ADMIN & POS" : "POS & STOCK"}
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-[#75616B] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleNav.map(({ href, label, staffLabel, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          const displayLabel = !isSuperAdmin && staffLabel ? staffLabel : label;
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-[#FCEEF3] text-[#9E2A55] shadow-xs"
                  : "text-[#4A3740] hover:bg-[#FFF8FA] hover:text-[#D94B7F]"
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[#D94B7F]" : "text-[#9A8790]"}`} />
              <span>{displayLabel}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#E4E7EB] p-4 space-y-3">
        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-center gap-2 rounded-xl border border-[#CFD5DC] px-3 py-2 text-xs font-semibold text-[#4A3740] transition hover:border-[#D94B7F] hover:text-[#9E2A55]"
        >
          <ExternalLink className="h-3.5 w-3.5" /> View Live Storefront
        </Link>
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FFF8FA] px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[#24181E]">{session.name}</p>
            <p className="text-[10px] uppercase tracking-wider text-[#9E2A55]">
              {(session.adminRole || "admin").replace(/_/g, " ")}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E4E7EB] bg-white text-[#75616B] hover:border-rose-300 hover:text-rose-600 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF9FA]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{navContent}</div>
          <div className="flex-1 bg-black/30" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E4E7EB] bg-white/95 px-4 backdrop-blur-sm lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#CFD5DC] text-[#4A3740]"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="text-sm font-bold tracking-wider text-[#9E2A55]">{storeName}</span>
          <Link href="/admin/pos" className="rounded-full bg-[#D94B7F] px-3 py-1 text-xs font-semibold text-white">
            POS
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
