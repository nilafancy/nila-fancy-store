"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  History,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  ScanBarcode,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/badge";
import { InvoiceViewer } from "@/components/invoice/invoice-viewer";
import { extractInclusiveGstPaise, formatINR, getDiscountedPricePaise, rupeesToPaise } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";
import {
  buildWhatsAppBillMessage,
  buildWhatsAppBillUrl,
  normalizeWhatsAppPhone,
} from "@/lib/whatsapp";
import type { Customer, Order, Product, StoreSettings } from "@/lib/types";

interface PosLine {
  product: Product;
  quantity: number;
  unitPricePaise: number;
}

export function PosClient({
  settings,
  canOverridePrice = false,
}: {
  settings: StoreSettings;
  canOverridePrice?: boolean;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [history, setHistory] = useState<Order[]>([]);
  const [tab, setTab] = useState<"billing" | "history">("billing");

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<PosLine[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [customerPhone, setCustomerPhone] = useState("");
  const [discountRupees, setDiscountRupees] = useState("0");
  const [overrideGst, setOverrideGst] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "upi" | "split">("cash");
  const [cashReceived, setCashReceived] = useState("");
  const [splitCash, setSplitCash] = useState("");
  const [splitUpi, setSplitUpi] = useState("");
  const [upiRef, setUpiRef] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<Order | null>(null);
  const barcodeRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    const [pRes, cRes, oRes] = await Promise.all([
      fetch("/api/admin/products"),
      fetch("/api/admin/customers"),
      fetch("/api/admin/orders?channel=pos"),
    ]);
    if (pRes.ok) setProducts((await pRes.json()).products || []);
    if (cRes.ok) setCustomers((await cRes.json()).customers || []);
    if (oRes.ok) setHistory((await oRes.json()).orders || []);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addToCart = (product: Product) => {
    if (product.stock_qty <= 0) {
      toast.error(`${product.name} is out of stock.`);
      return;
    }
    const selling = getDiscountedPricePaise(product.price_paise, product.discount_type, product.discount_value);
    setCart((prev) => {
      const idx = prev.findIndex((l) => l.product.id === product.id);
      if (idx >= 0) {
        if (prev[idx].quantity >= product.stock_qty) {
          toast.warning(`Only ${product.stock_qty} available in stock.`);
          return prev;
        }
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { product, quantity: 1, unitPricePaise: selling }];
    });
  };

  // Barcode scanner / SKU enter handler
  const handleBarcodeEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const code = search.trim().toLowerCase();
    if (!code) return;
    const match = products.find(
      (p) => (p.barcode && p.barcode.toLowerCase() === code) || p.sku.toLowerCase() === code
    );
    if (match) {
      addToCart(match);
      setSearch("");
      toast.success(`Scanned: ${match.name}`);
    } else {
      const nameMatch = products.find((p) => p.name.toLowerCase().includes(code));
      if (nameMatch) {
        addToCart(nameMatch);
        setSearch("");
      } else {
        toast.error(`No product found for barcode/SKU: ${search}`);
      }
    }
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products.filter((p) => p.is_active);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q))
    );
  }, [products, search]);

  const subtotalPaise = cart.reduce((s, l) => s + l.unitPricePaise * l.quantity, 0);
  const discountPaise = Math.min(subtotalPaise, rupeesToPaise(discountRupees || "0"));
  const grandTotalPaise = Math.max(0, subtotalPaise - discountPaise);

  const gstPaise = useMemo(() => {
    const ov = overrideGst !== "" ? Number(overrideGst) : null;
    const rawGst = cart.reduce((s, l) => {
      const rate = ov !== null && Number.isFinite(ov) ? ov : Number(l.product.gst_percent || 0);
      return s + extractInclusiveGstPaise(l.unitPricePaise * l.quantity, rate);
    }, 0);
    return subtotalPaise > 0 ? Math.round((rawGst * grandTotalPaise) / subtotalPaise) : 0;
  }, [cart, overrideGst, subtotalPaise, grandTotalPaise]);

  const cashReceivedPaise = rupeesToPaise(cashReceived || "0");
  const balancePaise = Math.max(0, cashReceivedPaise - grandTotalPaise);

  const handleSelectCustomer = (id: string) => {
    setSelectedCustomerId(id);
    if (!id) {
      setCustomerName("Walk-in Customer");
      setCustomerPhone("");
      return;
    }
    const c = customers.find((x) => x.id === id);
    if (c) {
      setCustomerName(c.name);
      setCustomerPhone(c.phone || "");
    }
  };

  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      toast.error("Add items to bill first.");
      return;
    }
    if (paymentMethod === "cash" && cashReceived && cashReceivedPaise < grandTotalPaise) {
      toast.error("Cash received is less than grand total.");
      return;
    }
    if (paymentMethod === "split") {
      const totalSplit = rupeesToPaise(splitCash || "0") + rupeesToPaise(splitUpi || "0");
      if (totalSplit !== grandTotalPaise) {
        toast.error(`Split amounts must equal ${formatINR(grandTotalPaise, true)}.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/pos/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: selectedCustomerId || null,
          customer_name: customerName || "Walk-in Customer",
          customer_phone: customerPhone || null,
          discount_paise: discountPaise,
          override_gst_percent: overrideGst !== "" ? Number(overrideGst) : null,
          payment_method: paymentMethod,
          cash_received_paise:
            paymentMethod === "cash" ? (cashReceived ? cashReceivedPaise : grandTotalPaise) : null,
          cash_amount_paise: paymentMethod === "split" ? rupeesToPaise(splitCash || "0") : null,
          upi_amount_paise: paymentMethod === "split" ? rupeesToPaise(splitUpi || "0") : null,
          transaction_ref: upiRef || null,
          items: cart.map((l) => ({ product_id: l.product.id, quantity: l.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Billing failed");
      toast.success(`Bill ${data.order.order_number} completed & stock updated!`);
      setActiveInvoice(data.order);
      setCart([]);
      setSelectedCustomerId("");
      setCustomerName("Walk-in Customer");
      setCustomerPhone("");
      setDiscountRupees("0");
      setCashReceived("");
      setSplitCash("");
      setSplitUpi("");
      setUpiRef("");
      await loadData();
      barcodeRef.current?.focus();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to complete sale");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickWhatsApp = (order: Order) => {
    const normalized = normalizeWhatsAppPhone(order.customer_phone);
    if (!normalized) {
      setActiveInvoice(order);
      toast.info("Enter the customer's WhatsApp number to send this bill.");
      return;
    }
    const message = buildWhatsAppBillMessage(order, settings);
    const url = buildWhatsAppBillUrl(normalized, message);
    window.open(url, "_blank", "noopener,noreferrer");
    toast.success(`Opening WhatsApp bill for ${order.customer_phone}...`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#24181E]">Retail POS Billing</h1>
          <p className="text-xs text-[#75616B]">Barcode scanner ready • Instant stock deduction &amp; thermal/A4 invoice printing</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("billing")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === "billing" ? "bg-[#D94B7F] text-white" : "border border-[#CFD5DC] bg-white text-[#4A3740]"
            }`}
          >
            <ShoppingCart className="h-3.5 w-3.5" /> New Bill
          </button>
          <button
            type="button"
            onClick={() => setTab("history")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === "history" ? "bg-[#D94B7F] text-white" : "border border-[#CFD5DC] bg-white text-[#4A3740]"
            }`}
          >
            <History className="h-3.5 w-3.5" /> Invoice History ({history.length})
          </button>
        </div>
      </div>

      {tab === "history" ? (
        <div className="rounded-2xl border border-[#E4E7EB] bg-white p-5">
          {history.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#9A8790]">No POS invoices generated yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E4E7EB] text-[10px] uppercase tracking-wider text-[#75616B]">
                    <th className="py-2.5 pr-4">Invoice / Bill #</th>
                    <th className="py-2.5 pr-4">Customer</th>
                    <th className="py-2.5 pr-4">Method</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4 text-right">Total</th>
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F5]">
                  {history.map((o) => (
                    <tr key={o.id} className="hover:bg-[#FFF8FA]">
                      <td className="py-3 pr-4 font-bold">{o.invoice?.invoice_number || o.order_number}</td>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-[#24181E]">{o.customer_name}</div>
                        {o.customer_phone && (
                          <div className="text-[10px] text-[#75616B]">{o.customer_phone}</div>
                        )}
                      </td>
                      <td className="py-3 pr-4 uppercase">{o.payment_method}</td>
                      <td className="py-3 pr-4"><StatusBadge status={o.order_status} /></td>
                      <td className="py-3 pr-4 text-right font-bold tabular-nums">{formatINR(o.total_paise, true)}</td>
                      <td className="py-3 pr-4 text-[#75616B]">{formatDateTime(o.created_at)}</td>
                      <td className="py-3">
                        <div className="flex items-center gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => setActiveInvoice(o)}>
                            <Printer className="h-3.5 w-3.5" /> Receipt
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleQuickWhatsApp(o)}
                            className="border-emerald-200 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50"
                            title={o.customer_phone ? `Send bill to ${o.customer_phone} on WhatsApp` : "Add phone number to send on WhatsApp"}
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Scanner + Product Grid */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center gap-2 rounded-2xl border border-[#F0B4CA] bg-white p-3">
              <ScanBarcode className="h-5 w-5 shrink-0 text-[#D94B7F]" />
              <Input
                ref={barcodeRef}
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleBarcodeEnter}
                placeholder="Scan barcode or type SKU / product name & press Enter..."
                className="border-0 focus:ring-0"
              />
              <Search className="h-4 w-4 text-[#9A8790]" />
            </div>

            <div className="grid max-h-[620px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3">
              {filteredProducts.map((p) => {
                const img = p.images?.find((i) => i.is_primary)?.url || p.images?.[0]?.url || "/images/cat-hair-accessories.jpg";
                const price = getDiscountedPricePaise(p.price_paise, p.discount_type, p.discount_value);
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={p.stock_qty <= 0}
                    onClick={() => addToCart(p)}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4E7EB] bg-white text-left transition hover:border-[#D94B7F] hover:shadow-sm disabled:opacity-45 cursor-pointer"
                  >
                    <div className="relative h-28 w-full bg-[#FFF8FA]">
                      <img src={img} alt={p.name} className="h-full w-full object-cover" />
                      <span
                        className={`absolute top-2 right-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          p.stock_qty <= p.min_stock_qty
                            ? "bg-amber-100 text-amber-800"
                            : "bg-white/90 text-[#4A3740]"
                        }`}
                      >
                        Qty: {p.stock_qty}
                      </span>
                    </div>
                    <div className="p-2.5">
                      <p className="line-clamp-1 text-xs font-semibold text-[#24181E]">{p.name}</p>
                      <p className="text-[10px] text-[#9A8790]">{p.sku}</p>
                      <p className="mt-1 text-sm font-bold tabular-nums text-[#9E2A55]">{formatINR(price)}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Billing Cart */}
          <div className="flex flex-col rounded-3xl border border-[#F0B4CA]/70 bg-white p-5 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between border-b border-[#E4E7EB] pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#24181E]">Current Bill</h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Customer Select */}
            <div className="mb-3 grid gap-2 sm:grid-cols-12">
              <Select
                className="sm:col-span-7 px-2.5 text-xs"
                value={selectedCustomerId}
                onChange={(e) => handleSelectCustomer(e.target.value)}
              >
                <option value="">Walk-in Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.phone || "No ph"})</option>
                ))}
              </Select>
              <Input
                className="sm:col-span-5 text-xs"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="WhatsApp / Phone #"
              />
            </div>

            {/* Items */}
            <div className="max-h-56 flex-1 space-y-2 overflow-y-auto border-y border-[#E4E7EB] py-3">
              {cart.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#9A8790]">Scan a barcode or tap products to add them to the bill.</p>
              ) : (
                cart.map((l) => (
                  <div key={l.product.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#FFF8FA] px-3 py-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-[#24181E]">{l.product.name}</p>
                      <p className="text-[10px] text-[#75616B]">{formatINR(l.unitPricePaise)} each</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) =>
                            l.quantity <= 1
                              ? prev.filter((x) => x.product.id !== l.product.id)
                              : prev.map((x) => (x.product.id === l.product.id ? { ...x, quantity: x.quantity - 1 } : x))
                          )
                        }
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-[#CFD5DC] bg-white cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center font-bold tabular-nums">{l.quantity}</span>
                      <button
                        type="button"
                        onClick={() => addToCart(l.product)}
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-[#CFD5DC] bg-white cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="min-w-[58px] text-right font-bold tabular-nums">
                      {formatINR(l.unitPricePaise * l.quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCart((prev) => prev.filter((x) => x.product.id !== l.product.id))}
                      className="text-[#9A8790] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Discounts & GST (Admin Only) */}
            {canOverridePrice ? (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="pos-disc">Bill Discount (₹)</Label>
                  <Input
                    id="pos-disc"
                    type="number"
                    min="0"
                    step="1"
                    value={discountRupees}
                    onChange={(e) => setDiscountRupees(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="pos-gst">Override GST % (opt)</Label>
                  <Input
                    id="pos-gst"
                    type="number"
                    min="0"
                    max="28"
                    placeholder={`Default (${settings.default_gst_percent}%)`}
                    value={overrideGst}
                    onChange={(e) => setOverrideGst(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <p className="mt-3 rounded-xl bg-[#F8F9FA] px-3 py-2 text-[11px] text-[#75616B]">
                Product prices &amp; GST are locked. Only Admin can edit prices or apply discounts.
              </p>
            )}

            {/* Payment Mode */}
            <div className="mt-3">
              <Label>Payment Mode</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["cash", "upi", "split"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`rounded-xl border py-2 text-xs font-bold uppercase transition cursor-pointer ${
                      paymentMethod === m
                        ? "border-[#D94B7F] bg-[#FCEEF3] text-[#9E2A55]"
                        : "border-[#CFD5DC] text-[#4A3740]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === "cash" && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="pos-rec">Cash Received (₹)</Label>
                  <Input
                    id="pos-rec"
                    type="number"
                    min="0"
                    placeholder={(grandTotalPaise / 100).toFixed(2)}
                    value={cashReceived}
                    onChange={(e) => setCashReceived(e.target.value)}
                  />
                </div>
                <div className="flex flex-col justify-end rounded-xl bg-emerald-50 px-3 py-2 text-xs">
                  <span className="text-emerald-700">Balance Return</span>
                  <span className="text-base font-bold tabular-nums text-emerald-900">
                    {formatINR(balancePaise, true)}
                  </span>
                </div>
              </div>
            )}

            {paymentMethod === "upi" && (
              <div className="mt-3">
                <Label htmlFor="pos-upi-ref">UPI Reference (optional)</Label>
                <Input id="pos-upi-ref" value={upiRef} onChange={(e) => setUpiRef(e.target.value)} placeholder="UTR / Ref #" />
              </div>
            )}

            {paymentMethod === "split" && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <Label>Cash Part (₹)</Label>
                  <Input type="number" min="0" value={splitCash} onChange={(e) => setSplitCash(e.target.value)} />
                </div>
                <div>
                  <Label>UPI Part (₹)</Label>
                  <Input type="number" min="0" value={splitUpi} onChange={(e) => setSplitUpi(e.target.value)} />
                </div>
              </div>
            )}

            {/* Summary */}
            <div className="mt-4 space-y-1.5 border-t border-[#E4E7EB] pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-[#75616B]">Subtotal</span>
                <span className="tabular-nums font-medium">{formatINR(subtotalPaise, true)}</span>
              </div>
              {discountPaise > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatINR(discountPaise, true)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#75616B]">Incl. GST</span>
                <span className="tabular-nums font-medium">{formatINR(gstPaise, true)}</span>
              </div>
              <div className="flex justify-between pt-1 text-lg font-bold text-[#9E2A55]">
                <span>Grand Total</span>
                <span className="tabular-nums">{formatINR(grandTotalPaise, true)}</span>
              </div>
            </div>

            <Button size="lg" className="mt-4 w-full" disabled={submitting || cart.length === 0} onClick={handleCompleteSale}>
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? "Generating Bill..." : "Complete Sale & Print Invoice"}
            </Button>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {activeInvoice && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:p-8">
          <div className="relative w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveInvoice(null)}
              className="no-print absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#CFD5DC] hover:bg-[#FCEEF3] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="no-print font-display mb-4 text-2xl font-semibold text-[#24181E]">
              Tax Invoice — {activeInvoice.invoice?.invoice_number || activeInvoice.order_number}
            </h3>
            <InvoiceViewer order={activeInvoice} settings={settings} defaultFormat="80mm" showWhatsAppShare />
          </div>
        </div>
      )}
    </div>
  );
}
