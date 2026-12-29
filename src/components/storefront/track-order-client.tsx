"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Package, CheckCircle2, Clock, Truck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/badge";
import { InvoiceViewer } from "@/components/invoice/invoice-viewer";
import { formatDateTime } from "@/lib/utils";
import type { Order, StoreSettings } from "@/lib/types";

const STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"];

function TrackOrderInner({ settings }: { settings: StoreSettings }) {
  const sp = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(sp.get("order") || "");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const searchOrder = async (num: string, ph?: string) => {
    if (!num.trim()) return;
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ orderNumber: num.trim() });
      if (ph?.trim()) qs.set("phone", ph.trim());
      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Order not found");
      setOrder(data.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : "Could not find order");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const pre = sp.get("order");
    if (pre) searchOrder(pre);
  }, [sp]);

  const activeIdx = order ? STEPS.indexOf(order.order_status) : -1;

  return (
    <div className="space-y-8">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          searchOrder(orderNumber, phone);
        }}
        className="mx-auto max-w-2xl rounded-3xl border border-[#F0B4CA]/60 bg-[#FFF8FA] p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="track-num">Order Number *</Label>
            <Input
              id="track-num"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. NFS-261229-ABCD"
            />
          </div>
          <div>
            <Label htmlFor="track-ph">Phone Number (optional)</Label>
            <Input
              id="track-ph"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Last 10 digits"
            />
          </div>
        </div>
        <Button type="submit" disabled={loading} className="mt-4 w-full sm:w-auto">
          <Search className="h-4 w-4" />
          {loading ? "Checking..." : "Track Order"}
        </Button>
        {error && <p className="mt-3 text-xs font-semibold text-rose-600">{error}</p>}
      </form>

      {order && (
        <div className="space-y-8">
          <div className="rounded-3xl border border-[#E4E7EB] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E7EB] pb-4">
              <div>
                <p className="text-xs text-[#75616B]">Order Number</p>
                <h2 className="text-2xl font-bold text-[#24181E]">{order.order_number}</h2>
                <p className="text-xs text-[#75616B]">Placed on {formatDateTime(order.created_at)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={order.order_status} />
                <StatusBadge status={order.payment_status} />
              </div>
            </div>

            {order.order_status === "cancelled" || order.order_status === "returned" ? (
              <div className="mt-6 flex items-center gap-3 rounded-2xl bg-rose-50 p-4 text-sm text-rose-800">
                <XCircle className="h-5 w-5" />
                <span>This order has been marked as <strong>{order.order_status}</strong>.</span>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-5 gap-2">
                {STEPS.map((step, idx) => {
                  const done = idx <= activeIdx;
                  const Icon = idx === 0 ? Clock : idx === 1 ? CheckCircle2 : idx === 2 ? Package : idx === 3 ? Truck : CheckCircle2;
                  return (
                    <div key={step} className="flex flex-col items-center text-center">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                          done
                            ? "border-[#D94B7F] bg-[#D94B7F] text-white"
                            : "border-[#CFD5DC] bg-white text-[#9A8790]"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className={`mt-2 text-[11px] font-semibold capitalize ${done ? "text-[#9E2A55]" : "text-[#9A8790]"}`}>
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {order.payment?.status === "verification_pending" && (
              <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                UPI payment verification is pending manual review by our store team.
              </div>
            )}
            {order.payment?.status === "rejected" && (
              <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
                Payment rejected: {order.payment.rejection_reason || "Please contact store support."}
              </div>
            )}
          </div>

          <InvoiceViewer order={order} settings={settings} defaultFormat="a4" />
        </div>
      )}
    </div>
  );
}

export function TrackOrderClient({ settings }: { settings: StoreSettings }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-[#75616B]">Loading...</div>}>
      <TrackOrderInner settings={settings} />
    </Suspense>
  );
}
