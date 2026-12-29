"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Package, Heart, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/badge";
import { useCart } from "@/components/providers/cart-provider";
import { formatINR } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";
import type { Customer, Order, Product } from "@/lib/types";
import { ProductCard } from "./product-card";

export function AccountClient({ allProducts }: { allProducts: Product[] }) {
  const router = useRouter();
  const { wishlistIds } = useCart();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"profile" | "orders" | "wishlist">("profile");
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address_line1: "",
    city: "",
    state: "",
    pincode: "",
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/customer/me").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/customer/orders").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([me, ord]) => {
        if (me?.customer) {
          setCustomer(me.customer);
          setForm({
            name: me.customer.name || "",
            phone: me.customer.phone || "",
            address_line1: me.customer.address_line1 || "",
            city: me.customer.city || "",
            state: me.customer.state || "",
            pincode: me.customer.pincode || "",
          });
        }
        if (ord?.orders) setOrders(ord.orders);
      })
      .finally(() => setLoading(false));
  }, []);

  const wishlistProducts = allProducts.filter((p) => wishlistIds.includes(p.id));

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/auth/customer/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setCustomer(data.customer);
      toast.success("Profile updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/customer/logout", { method: "POST" });
    setCustomer(null);
    toast.success("Signed out");
    router.refresh();
  };

  if (loading) {
    return <div className="py-16 text-center text-sm text-[#75616B]">Loading account...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#F0B4CA]/60 bg-[#FFF8FA] p-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#24181E]">
            {customer ? `Hello, ${customer.name}` : "My Account & Wishlist"}
          </h1>
          <p className="text-xs text-[#75616B]">
            {customer ? customer.email : "Sign in to sync orders and save your delivery address."}
          </p>
        </div>
        {customer ? (
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </Button>
        ) : (
          <div className="flex gap-2">
            <Link href="/login"><Button size="sm">Sign In</Button></Link>
            <Link href="/register"><Button size="sm" variant="outline">Register</Button></Link>
          </div>
        )}
      </div>

      <div className="flex gap-2 border-b border-[#E4E7EB] pb-2">
        {[
          { key: "profile", label: "Profile", icon: User },
          { key: "orders", label: `My Orders (${orders.length})`, icon: Package },
          { key: "wishlist", label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key as typeof tab)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === key ? "bg-[#D94B7F] text-white" : "text-[#4A3740] hover:bg-[#FCEEF3]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        customer ? (
          <form onSubmit={saveProfile} className="max-w-xl space-y-4 rounded-3xl border border-[#E4E7EB] bg-white p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Full Name</Label>
                <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <Label>Phone</Label>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <Label>Address</Label>
                <Input value={form.address_line1} onChange={(e) => setForm({ ...form, address_line1: e.target.value })} />
              </div>
              <div>
                <Label>City</Label>
                <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div>
                <Label>State</Label>
                <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
              <div>
                <Label>Pincode</Label>
                <Input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
              </div>
            </div>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Profile"}</Button>
          </form>
        ) : (
          <div className="rounded-3xl border border-dashed border-[#CFD5DC] bg-[#FFF8FA] p-12 text-center">
            <p className="text-sm text-[#75616B]">Sign in or create an account to manage your profile and saved addresses.</p>
          </div>
        )
      )}

      {tab === "orders" && (
        orders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#CFD5DC] bg-[#FFF8FA] p-12 text-center">
            <p className="text-sm text-[#75616B]">No orders found for this account yet.</p>
            <Link href="/track-order" className="mt-4 inline-block text-xs font-semibold text-[#D94B7F] hover:underline">
              Placed a guest order? Track it here →
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E7EB] bg-white p-5">
                <div>
                  <p className="font-bold text-[#24181E]">{o.order_number}</p>
                  <p className="text-xs text-[#75616B]">{formatDateTime(o.created_at)} • {o.items?.length || 0} items</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={o.order_status} />
                  <StatusBadge status={o.payment_status} />
                  <span className="font-bold tabular-nums text-[#9E2A55]">{formatINR(o.total_paise)}</span>
                  <Link href={`/track-order?order=${encodeURIComponent(o.order_number)}`}>
                    <Button size="sm" variant="outline">View</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === "wishlist" && (
        wishlistProducts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#CFD5DC] bg-[#FFF8FA] p-12 text-center">
            <p className="text-sm text-[#75616B]">Your wishlist is empty. Tap the heart on any item to save it.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {wishlistProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )
      )}
    </div>
  );
}
