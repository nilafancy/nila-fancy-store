"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Eye, Printer, RotateCcw, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/badge";
import { InvoiceViewer } from "@/components/invoice/invoice-viewer";
import { formatINR } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";
import type { Order, OrderStatus, StoreSettings } from "@/lib/types";

export function OrdersAdminClient({ settings }: { settings: StoreSettings }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [channel, setChannel] = useState<"all" | "online" | "pos">("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [returnReason, setReturnReason] = useState("");
  const [restockReturn, setRestockReturn] = useState(true);

  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (channel !== "all") qs.set("channel", channel);
    if (statusFilter !== "all") qs.set("status", statusFilter);
    if (search.trim()) qs.set("search", search.trim());
    const res = await fetch(`/api/admin/orders?${qs.toString()}`);
    if (res.ok) setOrders((await res.json()).orders || []);
  }, [channel, statusFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const updateOrder = async (
    id: string,
    payload: { order_status?: OrderStatus; payment_action?: "approve" | "reject"; rejection_reason?: string }
  ) => {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Update failed");
      return;
    }
    toast.success("Order updated!");
    setSelected(data.order);
    await load();
  };

  const handleReturn = async (order: Order) => {
    if (!returnReason.trim()) {
      toast.error("Please enter a return reason.");
      return;
    }
    const res = await fetch("/api/admin/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order_id: order.id,
        reason: returnReason,
        refund_method: order.payment_method === "upi_qr" || order.payment_method === "upi" ? "upi" : "cash",
        restock_items: restockReturn,
        items: (order.items || []).map((i) => ({
          order_item_id: i.id,
          product_id: i.product_id,
          variant_id: i.variant_id,
          product_name: i.product_name,
          quantity: i.quantity,
          refund_paise: i.total_paise,
        })),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Return failed");
      return;
    }
    toast.success(`Return ${data.returnRecord.return_number} processed!`);
    setReturnReason("");
    setSelected(null);
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#24181E]">Orders &amp; Payment Verification</h1>
        <p className="text-xs text-[#75616B]">Review online &amp; POS orders, manually verify UPI QR screenshots, update fulfillment status, and handle returns.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E4E7EB] bg-white p-4">
        <div className="flex gap-1.5">
          {(["all", "online", "pos"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setChannel(c)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase cursor-pointer ${
                channel === c ? "bg-[#D94B7F] text-white" : "border border-[#CFD5DC] text-[#4A3740]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <Select className="w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="verification_pending">UPI Verification Pending</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="returned">Returned</option>
        </Select>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A8790]" />
          <Input className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order #, customer, phone..." />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E4E7EB] bg-white">
        {orders.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#9A8790]">No matching orders found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFF8FA] text-[10px] uppercase tracking-wider text-[#75616B]">
                <tr>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Order Status</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5]">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FFF8FA]/60">
                    <td className="px-4 py-3 font-bold text-[#24181E]">{o.order_number}</td>
                    <td className="px-4 py-3 uppercase font-semibold text-[#9E2A55] text-[10px]">{o.channel}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{o.customer_name}</p>
                      <p className="text-[10px] text-[#75616B]">{o.customer_phone || "-"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] uppercase text-[#75616B]">{o.payment_method.replace(/_/g, " ")}</span>
                        <StatusBadge status={o.payment_status} />
                      </div>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={o.order_status} /></td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">{formatINR(o.total_paise, true)}</td>
                    <td className="px-4 py-3 text-[#75616B]">{formatDateTime(o.created_at)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button size="sm" variant="blush" onClick={() => setSelected(o)}>
                          <Eye className="h-3.5 w-3.5" /> Manage
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setInvoiceOrder(o)}>
                          <Printer className="h-3.5 w-3.5" />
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

      {/* Order Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:p-8">
          <div className="relative w-full max-w-3xl space-y-5 rounded-3xl bg-white p-6 shadow-2xl">
            <button type="button" onClick={() => setSelected(null)} className="absolute top-4 right-4 rounded-full p-1.5 hover:bg-[#FCEEF3] cursor-pointer">
              <X className="h-5 w-5" />
            </button>
            <div className="border-b border-[#E4E7EB] pb-4">
              <h2 className="font-display text-2xl font-semibold text-[#24181E]">Order {selected.order_number}</h2>
              <p className="text-xs text-[#75616B]">
                {selected.customer_name} • {selected.customer_phone} • {selected.shipping_address || "Store Pickup / POS"}
              </p>
              <div className="mt-2 flex gap-2">
                <StatusBadge status={selected.order_status} />
                <StatusBadge status={selected.payment_status} />
              </div>
            </div>

            {/* Manual UPI Verification */}
            {selected.payment && selected.payment_method === "upi_qr" && (
              <div className="rounded-2xl border border-[#F0B4CA] bg-[#FFF8FA] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#9E2A55]">Manual UPI QR Payment Verification</h3>
                <p className="text-xs">
                  <strong>Transaction Ref / UTR:</strong> {selected.payment.transaction_ref || "Not provided"}
                </p>
                {selected.payment.screenshot_url && (
                  <a href={selected.payment.screenshot_url} target="_blank" rel="noreferrer" className="block">
                    <img src={selected.payment.screenshot_url} alt="Payment proof" className="max-h-56 rounded-xl border border-[#CFD5DC]" />
                  </a>
                )}
                {selected.payment.status === "verification_pending" && (
                  <div className="space-y-2 pt-2">
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => updateOrder(selected.id, { payment_action: "approve" })}>
                        <Check className="h-3.5 w-3.5" /> Approve Payment &amp; Confirm Order
                      </Button>
                    </div>
                    <div className="flex gap-2">
                      <Input placeholder="Rejection reason..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
                      <Button size="sm" variant="danger" onClick={() => updateOrder(selected.id, { payment_action: "reject", rejection_reason: rejectReason })}>
                        Reject
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Status Update */}
            <div className="rounded-2xl border border-[#E4E7EB] p-4">
              <Label>Update Order Status</Label>
              <div className="flex flex-wrap gap-2">
                {(["confirmed", "processing", "shipped", "delivered", "cancelled"] as OrderStatus[]).map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={selected.order_status === st ? "default" : "outline"}
                    onClick={() => updateOrder(selected.id, { order_status: st })}
                    className="capitalize"
                  >
                    {st}
                  </Button>
                ))}
              </div>
            </div>

            {/* Items */}
            <div className="rounded-2xl border border-[#E4E7EB] p-4">
              <h3 className="mb-2 text-xs font-bold uppercase text-[#75616B]">Items ({selected.items?.length || 0})</h3>
              <div className="divide-y divide-[#F1F3F5] text-xs">
                {(selected.items || []).map((i) => (
                  <div key={i.id} className="flex justify-between py-2">
                    <span>{i.product_name} × {i.quantity} <span className="text-[#9A8790]">({i.sku})</span></span>
                    <span className="font-bold tabular-nums">{formatINR(i.total_paise, true)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between border-t border-[#E4E7EB] pt-2 text-sm font-bold text-[#9E2A55]">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(selected.total_paise, true)}</span>
              </div>
            </div>

            {/* Process Return */}
            {selected.order_status !== "returned" && selected.order_status !== "cancelled" && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <RotateCcw className="h-3.5 w-3.5" /> Process Full Return / Refund
                </h3>
                <Input placeholder="Reason for return..." value={returnReason} onChange={(e) => setReturnReason(e.target.value)} />
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs text-amber-900 cursor-pointer">
                    <input type="checkbox" checked={restockReturn} onChange={(e) => setRestockReturn(e.target.checked)} />
                    Restock returned items back into inventory
                  </label>
                  <Button size="sm" variant="danger" onClick={() => handleReturn(selected)}>
                    Process Return
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:p-8">
          <div className="relative w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl">
            <button type="button" onClick={() => setInvoiceOrder(null)} className="no-print absolute top-4 right-4 rounded-full border border-[#CFD5DC] p-2 hover:bg-[#FCEEF3] cursor-pointer">
              <X className="h-4 w-4" />
            </button>
            <InvoiceViewer order={invoiceOrder} settings={settings} defaultFormat="a4" />
          </div>
        </div>
      )}
    </div>
  );
}
