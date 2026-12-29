"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Archive,
  Download,
  Edit3,
  FolderPlus,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatINR, paiseToRupees, rupeesToPaise } from "@/lib/money";
import type { Category, DiscountType, Product } from "@/lib/types";

interface ImgDraft {
  url: string;
  public_id?: string | null;
  alt_text?: string | null;
  is_primary?: boolean;
}

interface VarDraft {
  id?: string;
  name: string;
  sku?: string | null;
  priceRupees?: string;
  stock_qty: number;
}

export function ProductsAdminClient() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"products" | "categories">("products");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category_id: "",
    sku: "",
    barcode: "",
    short_description: "",
    description: "",
    priceRupees: "",
    purchasePriceRupees: "",
    discount_type: "none" as DiscountType,
    discount_value: "0",
    gst_percent: "12",
    stock_qty: "0",
    min_stock_qty: "5",
    unit: "pcs",
    is_featured: false,
    is_active: true,
    tags: "",
  });
  const [images, setImages] = useState<ImgDraft[]>([]);
  const [variants, setVariants] = useState<VarDraft[]>([]);

  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");

  const load = useCallback(async () => {
    const [pRes, cRes] = await Promise.all([
      fetch(`/api/admin/products${search ? `?search=${encodeURIComponent(search)}` : ""}`),
      fetch("/api/admin/categories"),
    ]);
    if (pRes.ok) setProducts((await pRes.json()).products || []);
    if (cRes.ok) setCategories((await cRes.json()).categories || []);
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm({
      name: "",
      category_id: categories[0]?.id || "",
      sku: "",
      barcode: "",
      short_description: "",
      description: "",
      priceRupees: "",
      purchasePriceRupees: "",
      discount_type: "none",
      discount_value: "0",
      gst_percent: "12",
      stock_qty: "10",
      min_stock_qty: "5",
      unit: "pcs",
      is_featured: false,
      is_active: true,
      tags: "",
    });
    setImages([]);
    setVariants([]);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      category_id: p.category_id || "",
      sku: p.sku,
      barcode: p.barcode || "",
      short_description: p.short_description || "",
      description: p.description || "",
      priceRupees: String(paiseToRupees(p.price_paise)),
      purchasePriceRupees: String(paiseToRupees(p.purchase_price_paise)),
      discount_type: p.discount_type,
      discount_value:
        p.discount_type === "flat"
          ? String(paiseToRupees(p.discount_value))
          : String(p.discount_value),
      gst_percent: String(p.gst_percent),
      stock_qty: String(p.stock_qty),
      min_stock_qty: String(p.min_stock_qty),
      unit: p.unit || "pcs",
      is_featured: p.is_featured,
      is_active: p.is_active,
      tags: (p.tags || []).join(", "),
    });
    setImages(
      (p.images || []).map((i) => ({
        url: i.url,
        public_id: i.public_id,
        alt_text: i.alt_text,
        is_primary: i.is_primary,
      }))
    );
    setVariants(
      (p.variants || []).map((v) => ({
        id: v.id,
        name: v.name,
        sku: v.sku,
        priceRupees: v.price_paise != null ? String(paiseToRupees(v.price_paise)) : "",
        stock_qty: v.stock_qty,
      }))
    );
    setModalOpen(true);
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "products");
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        setImages((prev) => [
          ...prev,
          { url: data.url, public_id: data.public_id, alt_text: form.name, is_primary: prev.length === 0 },
        ]);
      }
      toast.success("Image(s) uploaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const removeImage = async (idx: number) => {
    const target = images[idx];
    if (target.public_id) {
      fetch("/api/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ public_id: target.public_id }),
      }).catch(() => {});
    }
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length && !next.some((i) => i.is_primary)) next[0].is_primary = true;
      return next;
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        category_id: form.category_id || null,
        sku: form.sku,
        barcode: form.barcode || null,
        short_description: form.short_description || null,
        description: form.description || null,
        price_paise: rupeesToPaise(form.priceRupees),
        purchase_price_paise: rupeesToPaise(form.purchasePriceRupees || "0"),
        discount_type: form.discount_type,
        discount_value:
          form.discount_type === "flat"
            ? rupeesToPaise(form.discount_value || "0")
            : Math.round(Number(form.discount_value || 0)),
        gst_percent: Number(form.gst_percent || 0),
        stock_qty: Math.max(0, Math.round(Number(form.stock_qty || 0))),
        min_stock_qty: Math.max(0, Math.round(Number(form.min_stock_qty || 0))),
        unit: form.unit || "pcs",
        is_featured: form.is_featured,
        is_active: form.is_active,
        tags: form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        images,
        variants: variants
          .filter((v) => v.name.trim())
          .map((v) => ({
            id: v.id,
            name: v.name.trim(),
            sku: v.sku || null,
            price_paise: v.priceRupees ? rupeesToPaise(v.priceRupees) : null,
            stock_qty: Math.max(0, Math.round(Number(v.stock_qty || 0))),
            attributes: {},
            is_active: true,
          })),
      };

      const url = editing ? `/api/admin/products/${editing.id}` : "/api/admin/products";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast.success(editing ? "Product updated!" : "Product created!");
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (p: Product) => {
    if (!confirm(`Archive "${p.name}"? It will be hidden from the store safely.`)) return;
    const res = await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Product archived safely");
      await load();
    } else {
      toast.error("Could not archive product");
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/products/io", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      toast.success(`Imported ${data.imported} of ${data.totalRows} products.`);
      if (data.errors?.length) toast.warning(`${data.errors.length} row(s) skipped.`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Import failed");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName, description: newCatDesc, sort_order: categories.length + 1 }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Failed");
      return;
    }
    toast.success("Category created!");
    setNewCatName("");
    setNewCatDesc("");
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#24181E]">Products &amp; Catalog</h1>
          <p className="text-xs text-[#75616B]">Multi-image Cloudinary uploads, variants, pricing, GST, Excel/CSV import &amp; export.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.location.assign("/api/admin/products/io?format=xlsx")}>
            <Download className="h-3.5 w-3.5" /> Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.location.assign("/api/admin/products/io?format=csv")}>
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
          <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#CFD5DC] bg-white px-3.5 text-xs font-medium text-[#24181E] hover:border-[#D94B7F]">
            {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            Import
            <input type="file" accept=".csv,.xlsx" className="hidden" onChange={handleImport} />
          </label>
          <Button size="sm" onClick={openNew}>
            <Plus className="h-4 w-4" /> Add Product
          </Button>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("products")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${
            tab === "products" ? "bg-[#D94B7F] text-white" : "border border-[#CFD5DC] bg-white text-[#4A3740]"
          }`}
        >
          Products ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("categories")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${
            tab === "categories" ? "bg-[#D94B7F] text-white" : "border border-[#CFD5DC] bg-white text-[#4A3740]"
          }`}
        >
          Categories ({categories.length})
        </button>
      </div>

      {tab === "categories" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={handleCreateCategory} className="h-fit space-y-4 rounded-2xl border border-[#E4E7EB] bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#24181E]">
              <FolderPlus className="h-4 w-4 text-[#D94B7F]" /> Add Category
            </h2>
            <div>
              <Label>Name *</Label>
              <Input required value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="e.g. Bridal Sets" />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={newCatDesc} onChange={(e) => setNewCatDesc(e.target.value)} />
            </div>
            <Button type="submit" className="w-full">Create Category</Button>
          </form>
          <div className="rounded-2xl border border-[#E4E7EB] bg-white p-5 lg:col-span-2">
            <div className="divide-y divide-[#F1F3F5]">
              {categories.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="flex items-center gap-3">
                    <img src={c.image_url || "/images/cat-hair-accessories.jpg"} alt={c.name} className="h-11 w-11 rounded-xl object-cover" />
                    <div>
                      <p className="text-sm font-bold text-[#24181E]">{c.name}</p>
                      <p className="text-[11px] text-[#75616B]">/{c.slug} • {c.description}</p>
                    </div>
                  </div>
                  <Badge tone={c.is_active ? "success" : "silver"}>{c.is_active ? "Active" : "Hidden"}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A8790]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, SKU, or barcode..."
              className="pl-10"
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E4E7EB] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FFF8FA] text-[10px] uppercase tracking-wider text-[#75616B]">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">SKU / Barcode</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Cost</th>
                    <th className="px-4 py-3 text-center">GST</th>
                    <th className="px-4 py-3 text-center">Stock</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F5]">
                  {products.map((p) => {
                    const img = p.images?.find((i) => i.is_primary)?.url || p.images?.[0]?.url || "/images/cat-hair-accessories.jpg";
                    return (
                      <tr key={p.id} className="hover:bg-[#FFF8FA]/60">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img src={img} alt={p.name} className="h-10 w-10 rounded-lg object-cover" />
                            <div>
                              <p className="font-semibold text-[#24181E] flex items-center gap-1">
                                {p.name}
                                {p.is_featured && <Star className="h-3 w-3 fill-[#D94B7F] text-[#D94B7F]" />}
                              </p>
                              <p className="text-[10px] text-[#75616B]">{p.images?.length || 0} photo(s) • {p.variants?.length || 0} variant(s)</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px]">
                          <div>{p.sku}</div>
                          <div className="text-[#9A8790]">{p.barcode || "-"}</div>
                        </td>
                        <td className="px-4 py-3 text-[#4A3740]">{p.category?.name || "-"}</td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums">{formatINR(p.price_paise)}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-[#75616B]">{formatINR(p.purchase_price_paise)}</td>
                        <td className="px-4 py-3 text-center tabular-nums">{p.gst_percent}%</td>
                        <td className="px-4 py-3 text-center">
                          <Badge tone={p.stock_qty === 0 ? "danger" : p.stock_qty <= p.min_stock_qty ? "warning" : "success"}>
                            {p.stock_qty}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={p.is_active ? "success" : "silver"}>{p.is_active ? "Active" : "Inactive"}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button type="button" onClick={() => openEdit(p)} className="rounded-lg p-1.5 text-[#4A3740] hover:bg-[#FCEEF3] hover:text-[#9E2A55] cursor-pointer" title="Edit">
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button type="button" onClick={() => handleArchive(p)} className="rounded-lg p-1.5 text-[#9A8790] hover:bg-rose-50 hover:text-rose-600 cursor-pointer" title="Archive">
                              <Archive className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:p-8">
          <form onSubmit={handleSaveProduct} className="relative w-full max-w-3xl space-y-5 rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E4E7EB] pb-4">
              <h2 className="font-display text-2xl font-semibold text-[#24181E]">
                {editing ? "Edit Product" : "Add New Product"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-full p-1.5 hover:bg-[#FCEEF3] cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>Product Name *</Label>
                <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <Label>Category</Label>
                <Select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                  <option value="">Uncategorized</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </div>
              <div>
                <Label>SKU *</Label>
                <Input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="NFS-HA-010" />
              </div>
              <div>
                <Label>Barcode</Label>
                <Input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} placeholder="8901000..." />
              </div>
              <div>
                <Label>GST %</Label>
                <Input type="number" step="0.5" min="0" max="28" value={form.gst_percent} onChange={(e) => setForm({ ...form, gst_percent: e.target.value })} />
              </div>
              <div>
                <Label>Selling Price (₹) *</Label>
                <Input required type="number" step="0.01" min="0" value={form.priceRupees} onChange={(e) => setForm({ ...form, priceRupees: e.target.value })} />
              </div>
              <div>
                <Label>Purchase Price / Cost (₹)</Label>
                <Input type="number" step="0.01" min="0" value={form.purchasePriceRupees} onChange={(e) => setForm({ ...form, purchasePriceRupees: e.target.value })} />
              </div>
              <div>
                <Label>Discount Type</Label>
                <Select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value as DiscountType })}>
                  <option value="none">No Discount</option>
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </Select>
              </div>
              <div>
                <Label>Discount Value</Label>
                <Input type="number" step="0.01" min="0" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} />
              </div>
              <div>
                <Label>Stock Quantity</Label>
                <Input type="number" min="0" value={form.stock_qty} onChange={(e) => setForm({ ...form, stock_qty: e.target.value })} />
              </div>
              <div>
                <Label>Minimum Stock Alert</Label>
                <Input type="number" min="0" value={form.min_stock_qty} onChange={(e) => setForm({ ...form, min_stock_qty: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <Label>Short Description</Label>
                <Input value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <Label>Full Description</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <Label>Tags (comma separated)</Label>
                <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="pearl, bridal, bestseller" />
              </div>
            </div>

            {/* Multiple Images */}
            <div className="rounded-2xl border border-[#E4E7EB] bg-[#FFF8FA] p-4">
              <div className="mb-3 flex items-center justify-between">
                <Label className="mb-0">Product Images (Multi-upload)</Label>
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#D94B7F] px-3.5 text-xs font-semibold text-white hover:bg-[#BF3668]">
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  Upload Images
                  <input type="file" multiple accept="image/*" className="hidden" onChange={handleUploadImage} />
                </label>
              </div>
              {images.length === 0 ? (
                <p className="text-xs text-[#75616B]">No images uploaded yet. JPG, PNG, WebP up to 5 MB each.</p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {images.map((img, idx) => (
                    <div key={`${img.url}-${idx}`} className="relative overflow-hidden rounded-xl border border-[#CFD5DC] bg-white">
                      <img src={img.url} alt="" className="h-20 w-20 object-cover" />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.map((x, i) => ({ ...x, is_primary: i === idx })))
                        }
                        className={`block w-full py-0.5 text-[9px] font-bold uppercase cursor-pointer ${
                          img.is_primary ? "bg-[#D94B7F] text-white" : "bg-[#F1F3F5] text-[#4A3740]"
                        }`}
                      >
                        {img.is_primary ? "Primary" : "Set Primary"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Variants */}
            <div className="rounded-2xl border border-[#E4E7EB] p-4">
              <div className="mb-3 flex items-center justify-between">
                <Label className="mb-0">Variations (Color / Size)</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setVariants((prev) => [...prev, { name: "", sku: "", priceRupees: "", stock_qty: 0 }])}
                >
                  <Plus className="h-3 w-3" /> Add Variant
                </Button>
              </div>
              <div className="space-y-2">
                {variants.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <Input
                      className="col-span-4"
                      placeholder="Name (e.g. Rose Gold)"
                      value={v.name}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
                    />
                    <Input
                      className="col-span-3"
                      placeholder="SKU"
                      value={v.sku || ""}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x)))}
                    />
                    <Input
                      className="col-span-2"
                      type="number"
                      placeholder="Price ₹"
                      value={v.priceRupees || ""}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, priceRupees: e.target.value } : x)))}
                    />
                    <Input
                      className="col-span-2"
                      type="number"
                      placeholder="Qty"
                      value={v.stock_qty}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, stock_qty: Number(e.target.value) } : x)))}
                    />
                    <button
                      type="button"
                      onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-1 flex items-center justify-center text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#4A3740] cursor-pointer">
                <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
                Featured on Homepage
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#4A3740] cursor-pointer">
                <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                Active (visible in store)
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#E4E7EB] pt-4">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save Changes" : "Create Product"}</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
