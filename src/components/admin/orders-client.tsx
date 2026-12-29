"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Download,
  Edit3,
  Eye,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/badge";
import { InvoiceViewer } from "@/components/invoice/invoice-viewer";
import { formatINR } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";
import type { Order, OrderStatus, PaymentMethod, PaymentStatus, StoreSettings } from "@/lib/types";

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  "pending",
  "verification_pending",
  "paid",
  "failed",
  "rejected",
  "refunded",
  "partially_refunded",
];

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "upi_qr", label: "UPI QR (Online)" },
  { value: "cod", label: "Cash on Delivery" },
  { value: "pay_at_store", label: "Pay at Store" },
  { value: "cash", label: "Cash (POS)" },
  { value: "upi", label: "UPI (POS)" },
  { value: "split", label: "Split (Cash + UPI)" },
];

export function OrdersAdminClient({ settings }: { settings: StoreSettings }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [channel, setChannel] = useState<"all" | "online" | "pos">("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selected, setSelected] = useState<Order | null>(null);
  const [modalTab, setModalTab] = useState<"manage" | "edit" | "items">("manage");
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const [rejectReason, setRejectReason] = useState("");
  const [returnReason, setReturnReason] = useState("");
  const [restockReturn, setRestockReturn] = useState(true);
  const [restockDelete, setRestockDelete] = useState(true);
  const [saving, setSaving] = useState(false);

  // Payment override draft
  const [payDraft, setPayDraft] = useState({
    payment_method: "upi_qr" as PaymentMethod,
    payment_status: "pending" as PaymentStatus,
    transaction_ref: "",
    rejection_reason: "",
  });

  // Order details edit draft
  const [editDraft, setEditDraft] = useState({
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    shipping_address: "",
    shipping_city: "",
    shipping_state: "",
    shipping_pincode: "",
    notes: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (channel !== "all") qs.set("channel", channel);
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (search.trim()) qs.set("search", search.trim());
      const res = await fetch(`/api/admin/orders?${qs.toString()}`);
      if (res.ok) {
        const list = (await res.json()).orders || [];
        setOrders(list);
        setSelectedIds((prev) => prev.filter((id) => list.some((o: Order) => o.id === id)));
      }
    } finally {
      setLoading(false);
    }
  }, [channel, statusFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const openManage = (o: Order, tab: "manage" | "edit" | "items" = "manage") => {
    setSelected(o);
    setModalTab(tab);
    setRejectReason(o.payment?.rejection_reason || "");
    setPayDraft({
      payment_method: o.payment_method,
      payment_status: o.payment_status,
      transaction_ref: o.payment?.transaction_ref || "",
      rejection_reason: o.payment?.rejection_reason || "",
    });
    setEditDraft({
      customer_name: o.customer_name || "",
      customer_phone: o.customer_phone || "",
      customer_email: o.customer_email || "",
      shipping_address: o.shipping_address || "",
      shipping_city: o.shipping_city || "",
      shipping_state: o.shipping_state || "",
      shipping_pincode: o.shipping_pincode || "",
      notes: o.notes || "",
    });
  };

  const stats = useMemo(() => {
    const pendingVerify = orders.filter((o) => o.payment_status === "verification_pending").length;
    const paid = orders.filter((o) => o.payment_status === "paid").length;
    const rejectedOrCancelled = orders.filter(
      (o) => o.payment_status === "rejected" || o.order_status === "cancelled"
    ).length;
    return { total: orders.length, pendingVerify, paid, rejectedOrCancelled };
  }, [orders]);

  const updateOrder = async (
    id: string,
    payload: Record<string, unknown>,
    successMsg = "Order updated!"
  ) => {
    setSaving(true);
    try {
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
      toast.success(successMsg);
      openManage(data.order, modalTab);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const deleteOrder = async (order: Order, restock = true) => {
    const note =
      order.order_status !== "cancelled" && order.order_status !== "returned" && restock
        ? " Item quantities will be restocked."
        : "";
    if (!confirm(`Permanently delete order ${order.order_number}?${note} This cannot be undone.`)) {
      return;
    }
    const res = await fetch(`/api/admin/orders/${order.id}?restock=${restock ? "true" : "false"}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Could not delete order");
      return;
    }
    toast.success(`Order ${order.order_number} deleted.`);
    if (selected?.id === order.id) setSelected(null);
    await load();
  };

  const runBulkAction = async (
    action: "update_status" | "approve_payment" | "reject_payment" | "delete",
    order_status?: OrderStatus
  ) => {
    if (selectedIds.length === 0) return;
    if (
      action === "delete" &&
      !confirm(`Permanently delete ${selectedIds.length} selected order(s)? This cannot be undone.`)
    ) {
      return;
    }
    const res = await fetch("/api/admin/orders/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: selectedIds, action, order_status, restock_items: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Bulk action failed");
      return;
    }
    toast.success(`Updated ${data.processed} of ${data.total} order(s).`);
    setSelectedIds([]);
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

  const allChecked = orders.length > 0 && selectedIds.length === orders.length;
  const toggleAll = () => setSelectedIds(allChecked ? [] : orders.map((o) => o.id));
  const toggleOne = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#24181E]">Orders &amp; Payment Verification</h1>
          <p className="text-xs text-[#75616B]">
            Full control over online &amp; POS orders: verify/override payments, edit customer &amp; shipping details, process returns, and delete test/invalid records.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.location.assign("/api/admin/reports/export?type=sales&format=xlsx")}>
            <Download className="h-3.5 w-3.5" /> Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.location.assign("/api/admin/reports/export?type=sales&format=csv")}>
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Live Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E4E7EB] bg-white p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#75616B]">Shown Orders</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#24181E]">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-800">UPI Pending Check</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-amber-800">{stats.pendingVerify}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800">Paid / Approved</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-800">{stats.paid}</p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-700">Rejected / Cancelled</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-rose-700">{stats.rejectedOrCancelled}</p>
        </div>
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
        <Select className="w-52" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="verification_pending">UPI Verification Pending</option>
          <option value="paid">Payment Paid</option>
          <option value="rejected">Payment Rejected</option>
          <option value="pending">Order Pending</option>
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

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F0B4CA] bg-[#FCEEF3] px-4 py-3 text-xs">
          <span className="font-bold text-[#9E2A55]">{selectedIds.length} order(s) selected</span>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => runBulkAction("approve_payment")}>
              <Check className="h-3.5 w-3.5" /> Approve Payments
            </Button>
            <Button size="sm" variant="outline" onClick={() => runBulkAction("update_status", "confirmed")}>Mark Confirmed</Button>
            <Button size="sm" variant="outline" onClick={() => runBulkAction("update_status", "delivered")}>Mark Delivered</Button>
            <Button size="sm" variant="outline" onClick={() => runBulkAction("update_status", "cancelled")}>Cancel</Button>
            <Button size="sm" variant="danger" onClick={() => runBulkAction("delete")}>
              <Trash2 className="h-3.5 w-3.5" /> Delete Selected
            </Button>
            <button type="button" onClick={() => setSelectedIds([])} className="px-2 text-xs font-semibold text-[#75616B] hover:underline cursor-pointer">
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E4E7EB] bg-white">
        {orders.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#9A8790]">No matching orders found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFF8FA] text-[10px] uppercase tracking-wider text-[#75616B]">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="Select all orders" className="cursor-pointer" />
                  </th>
                  <th className="px-3 py-3">Order #</th>
                  <th className="px-3 py-3">Channel</th>
                  <th className="px-3 py-3">Customer</th>
                  <th className="px-3 py-3">Payment</th>
                  <th className="px-3 py-3">Order Status</th>
                  <th className="px-3 py-3 text-right">Total</th>
                  <th className="px-3 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5]">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FFF8FA]/60">
                    <td className="px-4 py-3">
                      <input type="checkbox" checked={selectedIds.includes(o.id)} onChange={() => toggleOne(o.id)} aria-label={`Select ${o.order_number}`} className="cursor-pointer" />
                    </td>
                    <td className="px-3 py-3 font-bold text-[#24181E] whitespace-nowrap">{o.order_number}</td>
                    <td className="px-3 py-3 uppercase font-semibold text-[#9E2A55] text-[10px]">{o.channel}</td>
                    <td className="px-3 py-3">
                      <p className="font-semibold">{o.customer_name}</p>
                      <p className="text-[10px] text-[#75616B]">{o.customer_phone || "-"}</p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span className="text-[10px] uppercase text-[#75616B]">{o.payment_method.replace(/_/g, " ")}</span>
                        <StatusBadge status={o.payment_status} />
                      </div>
                    </td>
                    <td className="px-3 py-3"><StatusBadge status={o.order_status} /></td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums whitespace-nowrap">{formatINR(o.total_paise, true)}</td>
                    <td className="px-3 py-3 text-[#75616B] whitespace-nowrap">{formatDateTime(o.created_at)}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <Button size="sm" variant="blush" onClick={() => openManage(o, "manage")}>
                          <Eye className="h-3.5 w-3.5" /> Manage
                        </Button>
                        <Button size="sm" variant="outline" title="Edit details" onClick={() => openManage(o, "edit")}>
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="sm" variant="outline" title="Print invoice" onClick={() => setInvoiceOrder(o)}>
                          <Printer className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          title="Delete order"
                          className="text-rose-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => deleteOrder(o, true)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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

      {/* Order Manage Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:p-8">
          <div className="relative w-full max-w-3xl space-y-5 rounded-3xl bg-white p-6 shadow-2xl">
            <button type="button" onClick={() => setSelected(null)} className="absolute top-4 right-4 rounded-full p-1.5 hover:bg-[#FCEEF3] cursor-pointer">
              <X className="h-5 w-5" />
            </button>

            <div className="border-b border-[#E4E7EB] pb-4 pr-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#24181E]">Order {selected.order_number}</h2>
                  <p className="text-xs text-[#75616B]">
                    {selected.customer_name} • {selected.customer_phone || "No phone"} • {selected.channel.toUpperCase()} • {formatDateTime(selected.created_at)}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setInvoiceOrder(selected)}>
                  <Printer className="h-3.5 w-3.5" /> Invoice
                </Button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <StatusBadge status={selected.order_status} />
                <StatusBadge status={selected.payment_status} />
                <span className="rounded-full border border-[#E4E7EB] bg-[#F8F9FA] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#9E2A55]">
                  {formatINR(selected.total_paise, true)}
                </span>
              </div>
            </div>

            {/* Modal Tabs */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: "manage", label: "Payment & Status" },
                { id: "edit", label: "Edit Order Details" },
                { id: "items", label: "Items, Returns & Delete" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setModalTab(t.id as typeof modalTab)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                    modalTab === t.id
                      ? "bg-[#D94B7F] text-white"
                      : "border border-[#CFD5DC] bg-white text-[#4A3740] hover:border-[#D94B7F]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {modalTab === "manage" && (
              <div className="space-y-4">
                {/* Payment Verification & Full Override */}
                <div className="rounded-2xl border border-[#F0B4CA] bg-[#FFF8FA] p-4 space-y-4">
                  <h3 className="text-sm font-bold text-[#9E2A55]">Payment Verification &amp; Management</h3>

                  {selected.payment?.screenshot_url && (
                    <div>
                      <p className="mb-1 text-[11px] font-semibold text-[#4A3740]">Uploaded Payment Screenshot:</p>
                      <a href={selected.payment.screenshot_url} target="_blank" rel="noreferrer" className="inline-block">
                        <img src={selected.payment.screenshot_url} alt="Payment proof" className="max-h-52 rounded-xl border border-[#CFD5DC]" />
                      </a>
                    </div>
                  )}

                  {/* Quick Verify / Reset Buttons (ALWAYS available!) */}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={saving}
                      className="bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => updateOrder(selected.id, { payment_action: "approve" }, "Payment approved & marked Paid!")}
                    >
                      <Check className="h-3.5 w-3.5" /> Approve / Mark Paid
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      onClick={() => updateOrder(selected.id, { payment_action: "reset_pending" }, "Payment reset to Pending!")}
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Reset to Pending
                    </Button>
                  </div>

                  <div className="flex gap-2">
                    <Input
                      placeholder="Rejection reason (optional)..."
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    />
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={saving}
                      onClick={() => updateOrder(selected.id, { payment_action: "reject", rejection_reason: rejectReason }, "Payment marked Rejected.")}
                    >
                      Reject Payment
                    </Button>
                  </div>

                  {/* Direct Payment Field Editor */}
                  <div className="grid gap-3 border-t border-[#F0B4CA]/50 pt-4 sm:grid-cols-2">
                    <div>
                      <Label>Payment Method</Label>
                      <Select
                        value={payDraft.payment_method}
                        onChange={(e) => setPayDraft({ ...payDraft, payment_method: e.target.value as PaymentMethod })}
                      >
                        {PAYMENT_METHODS.map((m) => (
                          <option key={m.value} value={m.value}>{m.label}</option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <Label>Payment Status</Label>
                      <Select
                        value={payDraft.payment_status}
                        onChange={(e) => setPayDraft({ ...payDraft, payment_status: e.target.value as PaymentStatus })}
                      >
                        {PAYMENT_STATUSES.map((ps) => (
                          <option key={ps} value={ps}>{ps.replace(/_/g, " ")}</option>
                        ))}
                      </Select>
                    </div>
                    <div className="sm:col-span-2">
                      <Label>Transaction Reference / UTR</Label>
                      <Input
                        value={payDraft.transaction_ref}
                        onChange={(e) => setPayDraft({ ...payDraft, transaction_ref: e.target.value })}
                        placeholder="Enter UPI UTR / receipt ref..."
                      />
                    </div>
                    <div className="sm:col-span-2 flex justify-end">
                      <Button
                        size="sm"
                        disabled={saving}
                        onClick={() => updateOrder(selected.id, payDraft, "Payment details saved!")}
                      >
                        <Save className="h-3.5 w-3.5" /> Save Payment Details
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Order Status Buttons (all 7 statuses including pending) */}
                <div className="rounded-2xl border border-[#E4E7EB] p-4">
                  <Label>Update Order Status</Label>
                  <div className="flex flex-wrap gap-2">
                    {ORDER_STATUSES.map((st) => (
                      <Button
                        key={st}
                        size="sm"
                        disabled={saving}
                        variant={selected.order_status === st ? "default" : "outline"}
                        onClick={() => updateOrder(selected.id, { order_status: st }, `Order status set to ${st}.`)}
                        className="capitalize"
                      >
                        {st}
                      </Button>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-[#75616B]">
                    Note: Setting an uncancelled order to <strong>cancelled</strong> automatically restocks its items into inventory.
                  </p>
                </div>
              </div>
            )}

            {modalTab === "edit" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateOrder(selected.id, editDraft, "Customer & shipping details updated!");
                }}
                className="space-y-4 rounded-2xl border border-[#E4E7EB] p-5"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Customer Name *</Label>
                    <Input required value={editDraft.customer_name} onChange={(e) => setEditDraft({ ...editDraft, customer_name: e.target.value })} />
                  </div>
                  <div>
                    <Label>Phone Number</Label>
                    <Input value={editDraft.customer_phone} onChange={(e) => setEditDraft({ ...editDraft, customer_phone: e.target.value })} />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Email</Label>
                    <Input type="email" value={editDraft.customer_email} onChange={(e) => setEditDraft({ ...editDraft, customer_email: e.target.value })} />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Shipping Address</Label>
                    <Input value={editDraft.shipping_address} onChange={(e) => setEditDraft({ ...editDraft, shipping_address: e.target.value })} />
                  </div>
                  <div>
                    <Label>City</Label>
                    <Input value={editDraft.shipping_city} onChange={(e) => setEditDraft({ ...editDraft, shipping_city: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>State</Label>
                      <Input value={editDraft.shipping_state} onChange={(e) => setEditDraft({ ...editDraft, shipping_state: e.target.value })} />
                    </div>
                    <div>
                      <Label>Pincode</Label>
                      <Input value={editDraft.shipping_pincode} onChange={(e) => setEditDraft({ ...editDraft, shipping_pincode: e.target.value })} />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Admin / Order Notes</Label>
                    <Textarea value={editDraft.notes} onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })} placeholder="Add tracking ID, courier name, or internal notes..." />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" disabled={saving}>
                    <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Order Details"}
                  </Button>
                </div>
              </form>
            )}

            {modalTab === "items" && (
              <div className="space-y-4">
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
                  <div className="mt-2 space-y-1 border-t border-[#E4E7EB] pt-2 text-xs">
                    <div className="flex justify-between text-[#75616B]">
                      <span>Subtotal</span><span className="tabular-nums">{formatINR(selected.subtotal_paise, true)}</span>
                    </div>
                    {selected.discount_paise > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Discount</span><span className="tabular-nums">-{formatINR(selected.discount_paise, true)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#75616B]">
                      <span>Incl. GST</span><span className="tabular-nums">{formatINR(selected.gst_paise, true)}</span>
                    </div>
                    <div className="flex justify-between text-[#75616B]">
                      <span>Delivery</span><span className="tabular-nums">{formatINR(selected.delivery_charge_paise, true)}</span>
                    </div>
                    <div className="flex justify-between pt-1 text-sm font-bold text-[#9E2A55]">
                      <span>Grand Total</span><span className="tabular-nums">{formatINR(selected.total_paise, true)}</span>
                    </div>
                  </div>
                </div>

                {selected.order_status !== "returned" && selected.order_status !== "cancelled" && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                      <RotateCcw className="h-3.5 w-3.5" /> Process Full Return / Refund
                    </h3>
                    <Input placeholder="Reason for return..." value={returnReason} onChange={(e) => setReturnReason(e.target.value)} />
                    <div className="flex flex-wrap items-center justify-between gap-3">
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

                <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 space-y-3">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                    <Trash2 className="h-3.5 w-3.5" /> Delete Order Permanently
                  </h3>
                  <p className="text-[11px] text-rose-700">
                    Removes this order, its payment verification record, and invoice permanently from the database. Useful for clearing test or duplicate orders.
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-xs text-rose-800 cursor-pointer">
                      <input type="checkbox" checked={restockDelete} onChange={(e) => setRestockDelete(e.target.checked)} />
                      Restock items (if not already cancelled/returned)
                    </label>
                    <Button size="sm" variant="danger" onClick={() => deleteOrder(selected, restockDelete)}>
                      <Trash2 className="h-3.5 w-3.5" /> Delete Order
                    </Button>
                  </div>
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
            <InvoiceViewer order={invoiceOrder} settings={settings} defaultFormat="a4" showWhatsAppShare />
          </div>
        </div>
      )}
    </div>
  );
}
