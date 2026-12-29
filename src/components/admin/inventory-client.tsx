"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowDownUp, Building2, PackagePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatINR, paiseToRupees, rupeesToPaise } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";
import type { InventoryMovement, Product, Purchase, Supplier } from "@/lib/types";

export function InventoryClient({ canEdit = false }: { canEdit?: boolean }) {
  const [tab, setTab] = useState<"stock" | "movements" | "suppliers" | "purchases">("stock");
  const [products, setProducts] = useState<Product[]>([]);
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [totalValuePaise, setTotalValuePaise] = useState(0);

  const [adjForm, setAdjForm] = useState({ product_id: "", movement_type: "stock_in" as "stock_in" | "stock_out" | "adjustment", quantity: "10", reason: "" });
  const [supForm, setSupForm] = useState({ name: "", contact_person: "", phone: "", email: "", gst_number: "", address: "" });
  const [purForm, setPurForm] = useState({ supplier_id: "", invoice_ref: "", product_id: "", quantity: "10", unit_cost: "", gst_percent: "12" });

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/inventory");
    if (!res.ok) return;
    const data = await res.json();
    setProducts(data.products || []);
    setLowStock(data.lowStock || []);
    setMovements(data.movements || []);
    setSuppliers(data.suppliers || []);
    setPurchases(data.purchases || []);
    setTotalValuePaise(data.totalValuePaise || 0);
    if (!adjForm.product_id && data.products?.[0]) {
      setAdjForm((prev) => ({ ...prev, product_id: data.products[0].id }));
    }
    if (!purForm.product_id && data.products?.[0]) {
      setPurForm((prev) => ({ ...prev, product_id: data.products[0].id, unit_cost: String(paiseToRupees(data.products[0].purchase_price_paise)) }));
    }
    if (!purForm.supplier_id && data.suppliers?.[0]) {
      setPurForm((prev) => ({ ...prev, supplier_id: data.suppliers[0].id }));
    }
  }, [adjForm.product_id, purForm.product_id, purForm.supplier_id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/inventory/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: adjForm.product_id,
        movement_type: adjForm.movement_type,
        quantity: Number(adjForm.quantity),
        reason: adjForm.reason,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Failed");
      return;
    }
    toast.success(`Stock updated to ${data.product.stock_qty}!`);
    setAdjForm((prev) => ({ ...prev, reason: "" }));
    await load();
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(supForm),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Failed");
      return;
    }
    toast.success("Supplier added!");
    setSupForm({ name: "", contact_person: "", phone: "", email: "", gst_number: "", address: "" });
    await load();
  };

  const handleAddPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/purchases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        supplier_id: purForm.supplier_id || null,
        invoice_ref: purForm.invoice_ref || null,
        payment_status: "paid",
        items: [
          {
            product_id: purForm.product_id,
            quantity: Number(purForm.quantity),
            unit_cost_paise: rupeesToPaise(purForm.unit_cost || "0"),
            gst_percent: Number(purForm.gst_percent || 0),
          },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Purchase failed");
      return;
    }
    toast.success(`Purchase ${data.purchase.purchase_number} recorded & stock increased!`);
    setPurForm((prev) => ({ ...prev, invoice_ref: "" }));
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#24181E]">
            {canEdit ? "Inventory & Purchases" : "Stock Check (View Only)"}
          </h1>
          <p className="text-xs text-[#75616B]">
            {canEdit ? (
              <>
                Negative-stock protected • Live stock value:{" "}
                <strong className="text-[#9E2A55]">{formatINR(totalValuePaise)}</strong> • Low stock:{" "}
                <strong>{lowStock.length}</strong>
              </>
            ) : (
              <>
                Live stock quantities • Low stock items: <strong>{lowStock.length}</strong> • Only Admin can adjust stock or change prices.
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(canEdit ? (["stock", "movements", "suppliers", "purchases"] as const) : (["stock", "movements"] as const)).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                tab === t ? "bg-[#D94B7F] text-white" : "border border-[#CFD5DC] bg-white text-[#4A3740]"
              }`}
            >
              {t === "stock" && !canEdit ? "Current Stock" : t}
            </button>
          ))}
        </div>
      </div>

      {lowStock.length > 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700" />
          <span><strong>{lowStock.length} product(s)</strong> are at or below minimum stock: {lowStock.map((p) => `${p.name} (${p.stock_qty})`).join(", ")}</span>
        </div>
      )}

      {tab === "stock" && (
        <div className={`grid gap-6 ${canEdit ? "lg:grid-cols-3" : "grid-cols-1"}`}>
          {canEdit && (
            <form onSubmit={handleAdjust} className="h-fit space-y-4 rounded-2xl border border-[#E4E7EB] bg-white p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#24181E]">
                <ArrowDownUp className="h-4 w-4 text-[#D94B7F]" /> Stock Adjustment
              </h2>
              <div>
                <Label>Product</Label>
                <Select value={adjForm.product_id} onChange={(e) => setAdjForm({ ...adjForm, product_id: e.target.value })}>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} (Qty: {p.stock_qty})</option>)}
                </Select>
              </div>
              <div>
                <Label>Movement Type</Label>
                <Select value={adjForm.movement_type} onChange={(e) => setAdjForm({ ...adjForm, movement_type: e.target.value as typeof adjForm.movement_type })}>
                  <option value="stock_in">Stock In (+)</option>
                  <option value="stock_out">Stock Out (-)</option>
                  <option value="adjustment">Set Exact Stock (=)</option>
                </Select>
              </div>
              <div>
                <Label>Quantity</Label>
                <Input type="number" min="1" required value={adjForm.quantity} onChange={(e) => setAdjForm({ ...adjForm, quantity: e.target.value })} />
              </div>
              <div>
                <Label>Reason *</Label>
                <Input required value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })} placeholder="e.g. Restock, damaged item, audit" />
              </div>
              <Button type="submit" className="w-full">Apply Stock Update</Button>
            </form>
          )}

          <div className={`overflow-hidden rounded-2xl border border-[#E4E7EB] bg-white ${canEdit ? "lg:col-span-2" : ""}`}>
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFF8FA] text-[10px] uppercase tracking-wider text-[#75616B]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3 text-center">Stock</th>
                  <th className="px-4 py-3 text-center">Min</th>
                  {canEdit && <th className="px-4 py-3 text-right">Stock Value</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5]">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-semibold">{p.name}</td>
                    <td className="px-4 py-3 font-mono text-[11px]">{p.sku}</td>
                    <td className="px-4 py-3 text-center">
                      <Badge tone={p.stock_qty === 0 ? "danger" : p.stock_qty <= p.min_stock_qty ? "warning" : "success"}>
                        {p.stock_qty}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-center text-[#75616B]">{p.min_stock_qty}</td>
                    {canEdit && (
                      <td className="px-4 py-3 text-right font-bold tabular-nums">{formatINR(p.purchase_price_paise * p.stock_qty)}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "movements" && (
        <div className="overflow-hidden rounded-2xl border border-[#E4E7EB] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFF8FA] text-[10px] uppercase tracking-wider text-[#75616B]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3 text-center">Delta</th>
                  <th className="px-4 py-3 text-center">Prev → New</th>
                  <th className="px-4 py-3">Reason / Ref</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5]">
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2.5 font-semibold">{m.product_name} <span className="text-[10px] text-[#9A8790]">({m.sku})</span></td>
                    <td className="px-4 py-2.5 uppercase text-[10px] font-bold">{m.movement_type.replace(/_/g, " ")}</td>
                    <td className={`px-4 py-2.5 text-center font-bold tabular-nums ${m.quantity_delta >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                      {m.quantity_delta >= 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                    </td>
                    <td className="px-4 py-2.5 text-center tabular-nums text-[#75616B]">{m.previous_qty} → {m.new_qty}</td>
                    <td className="px-4 py-2.5 text-[#4A3740]">{m.reason}</td>
                    <td className="px-4 py-2.5 text-[#75616B]">{formatDateTime(m.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "suppliers" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={handleAddSupplier} className="h-fit space-y-3 rounded-2xl border border-[#E4E7EB] bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#24181E]">
              <Building2 className="h-4 w-4 text-[#D94B7F]" /> Add Supplier
            </h2>
            <div><Label>Company Name *</Label><Input required value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} /></div>
            <div><Label>Contact Person</Label><Input value={supForm.contact_person} onChange={(e) => setSupForm({ ...supForm, contact_person: e.target.value })} /></div>
            <div><Label>Phone</Label><Input value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} /></div>
            <div><Label>Email</Label><Input type="email" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} /></div>
            <div><Label>GST Number</Label><Input value={supForm.gst_number} onChange={(e) => setSupForm({ ...supForm, gst_number: e.target.value })} /></div>
            <div><Label>Address</Label><Input value={supForm.address} onChange={(e) => setSupForm({ ...supForm, address: e.target.value })} /></div>
            <Button type="submit" className="w-full">Add Supplier</Button>
          </form>
          <div className="space-y-3 lg:col-span-2">
            {suppliers.map((s) => (
              <div key={s.id} className="rounded-2xl border border-[#E4E7EB] bg-white p-4">
                <p className="font-bold text-[#24181E]">{s.name}</p>
                <p className="text-xs text-[#75616B]">{s.contact_person} • {s.phone} • {s.email}</p>
                <p className="text-xs text-[#4A3740] mt-1">{s.address} {s.gst_number ? `• GST: ${s.gst_number}` : ""}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "purchases" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={handleAddPurchase} className="h-fit space-y-3 rounded-2xl border border-[#E4E7EB] bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#24181E]">
              <PackagePlus className="h-4 w-4 text-[#D94B7F]" /> Record Purchase (Auto Stock-In)
            </h2>
            <div>
              <Label>Supplier</Label>
              <Select value={purForm.supplier_id} onChange={(e) => setPurForm({ ...purForm, supplier_id: e.target.value })}>
                <option value="">Direct Purchase</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <div><Label>Supplier Invoice Ref</Label><Input value={purForm.invoice_ref} onChange={(e) => setPurForm({ ...purForm, invoice_ref: e.target.value })} /></div>
            <div>
              <Label>Product</Label>
              <Select value={purForm.product_id} onChange={(e) => setPurForm({ ...purForm, product_id: e.target.value })}>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Qty</Label><Input type="number" min="1" required value={purForm.quantity} onChange={(e) => setPurForm({ ...purForm, quantity: e.target.value })} /></div>
              <div><Label>Unit Cost (₹)</Label><Input type="number" step="0.01" min="0" required value={purForm.unit_cost} onChange={(e) => setPurForm({ ...purForm, unit_cost: e.target.value })} /></div>
            </div>
            <div><Label>GST %</Label><Input type="number" min="0" max="28" value={purForm.gst_percent} onChange={(e) => setPurForm({ ...purForm, gst_percent: e.target.value })} /></div>
            <Button type="submit" className="w-full">Record Purchase</Button>
          </form>
          <div className="overflow-hidden rounded-2xl border border-[#E4E7EB] bg-white lg:col-span-2">
            {purchases.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#9A8790]">No purchases recorded yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FFF8FA] text-[10px] uppercase tracking-wider text-[#75616B]">
                  <tr>
                    <th className="px-4 py-3">Purchase #</th>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F5]">
                  {purchases.map((pu) => (
                    <tr key={pu.id}>
                      <td className="px-4 py-3 font-bold">{pu.purchase_number}</td>
                      <td className="px-4 py-3">{pu.supplier_name}</td>
                      <td className="px-4 py-3">{pu.items?.map((i) => `${i.product_name} × ${i.quantity}`).join(", ")}</td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">{formatINR(pu.total_paise, true)}</td>
                      <td className="px-4 py-3 text-[#75616B]">{pu.purchase_date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
