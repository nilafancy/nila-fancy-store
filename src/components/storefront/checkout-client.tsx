"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, QrCode, Store, Truck, Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/components/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { formatINR } from "@/lib/money";
import type { Order, StoreSettings } from "@/lib/types";

export function CheckoutClient({ settings }: { settings: StoreSettings }) {
  const { items, subtotalPaise, clearCart } = useCart();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [notes, setNotes] = useState("");

  const defaultMethod = settings.enable_upi_qr
    ? "upi_qr"
    : settings.enable_cod
      ? "cod"
      : "pay_at_store";
  const [paymentMethod, setPaymentMethod] = useState<"upi_qr" | "cod" | "pay_at_store">(defaultMethod);
  const [transactionRef, setTransactionRef] = useState("");
  const [screenshotUrl, setScreenshotUrl] = useState("");
  const [screenshotPublicId, setScreenshotPublicId] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [qrData, setQrData] = useState<{ qrUrl: string; upiId: string; accountName: string } | null>(null);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const delivery =
    paymentMethod === "pay_at_store" || subtotalPaise >= settings.free_delivery_threshold_paise
      ? 0
      : settings.delivery_charge_paise;
  const grandTotal = subtotalPaise + delivery;

  // Prefill from logged-in customer if any
  useEffect(() => {
    fetch("/api/auth/customer/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.customer) {
          setName(data.customer.name || "");
          setEmail(data.customer.email || "");
          setPhone(data.customer.phone || "");
          setAddress(data.customer.address_line1 || "");
          setCity(data.customer.city || "");
          setStateName(data.customer.state || "");
          setPincode(data.customer.pincode || "");
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (paymentMethod === "upi_qr" && grandTotal > 0) {
      fetch(`/api/payment/qr?amount=${grandTotal}`)
        .then((r) => r.json())
        .then((d) => setQrData(d))
        .catch(() => {});
    }
  }, [paymentMethod, grandTotal]);

  const handleUploadScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "payments");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setScreenshotUrl(data.url);
      setScreenshotPublicId(data.public_id);
      toast.success("Payment screenshot uploaded for verification.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }
    if (paymentMethod === "upi_qr" && !transactionRef.trim() && !screenshotUrl) {
      toast.error("Enter the UPI transaction reference ID or upload a screenshot.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: name,
          customer_email: email,
          customer_phone: phone,
          shipping_address: address,
          shipping_city: city,
          shipping_state: stateName,
          shipping_pincode: pincode,
          payment_method: paymentMethod,
          transaction_ref: transactionRef || null,
          screenshot_url: screenshotUrl || null,
          screenshot_public_id: screenshotPublicId || null,
          notes: notes || null,
          items: items.map((i) => ({
            product_id: i.productId,
            variant_id: i.variantId || null,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not place order");
      setPlacedOrder(data.order);
      clearCart();
      toast.success("Order placed successfully!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Order failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#F0B4CA] bg-[#FFF8FA] p-8 text-center sm:p-12">
        <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
        <h2 className="font-display mt-4 text-3xl font-semibold text-[#24181E]">
          Thank You for Your Order!
        </h2>
        <p className="mt-2 text-sm text-[#4A3740]">
          Order <span className="font-bold text-[#9E2A55]">{placedOrder.order_number}</span> has been recorded.
        </p>
        {placedOrder.payment_method === "upi_qr" && (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <p className="font-bold">Payment Status: Verification Pending</p>
            <p className="mt-1">
              Our team will manually verify your UPI payment reference/screenshot and confirm your order shortly.
            </p>
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/track-order?order=${encodeURIComponent(placedOrder.order_number)}`}>
            <Button>Track Order &amp; Invoice</Button>
          </Link>
          <Link href="/shop">
            <Button variant="outline">Continue Shopping</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[#CFD5DC] bg-[#FFF8FA] py-20 text-center">
        <p className="font-display text-3xl text-[#24181E]">Your bag is empty</p>
        <Link href="/shop" className="mt-5 inline-block">
          <Button>Explore Products</Button>
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handlePlaceOrder} className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {/* Contact & Shipping */}
        <section className="rounded-3xl border border-[#E4E7EB] bg-white p-6">
          <h2 className="font-display mb-5 text-2xl font-semibold text-[#24181E]">
            Contact &amp; Delivery Details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="co-name">Full Name *</Label>
              <Input id="co-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ananya Krishnan" />
            </div>
            <div>
              <Label htmlFor="co-phone">Phone Number *</Label>
              <Input id="co-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="co-email">Email (optional, for guest checkout)</Label>
              <Input id="co-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            {paymentMethod !== "pay_at_store" && (
              <>
                <div className="sm:col-span-2">
                  <Label htmlFor="co-addr">Delivery Address *</Label>
                  <Input id="co-addr" required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House no, Street, Landmark" />
                </div>
                <div>
                  <Label htmlFor="co-city">City *</Label>
                  <Input id="co-city" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="Chennai" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="co-state">State</Label>
                    <Input id="co-state" value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="Tamil Nadu" />
                  </div>
                  <div>
                    <Label htmlFor="co-pin">Pincode *</Label>
                    <Input id="co-pin" required value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="600017" />
                  </div>
                </div>
              </>
            )}
            <div className="sm:col-span-2">
              <Label htmlFor="co-notes">Order / Gift Note (optional)</Label>
              <Textarea id="co-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Gift message or delivery instruction..." />
            </div>
          </div>
        </section>

        {/* Payment Method */}
        <section className="rounded-3xl border border-[#E4E7EB] bg-white p-6">
          <h2 className="font-display mb-5 text-2xl font-semibold text-[#24181E]">
            Payment Method
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {settings.enable_upi_qr && (
              <button
                type="button"
                onClick={() => setPaymentMethod("upi_qr")}
                className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition cursor-pointer ${
                  paymentMethod === "upi_qr"
                    ? "border-[#D94B7F] bg-[#FCEEF3]/60 ring-1 ring-[#D94B7F]"
                    : "border-[#CFD5DC] hover:border-[#F0B4CA]"
                }`}
              >
                <QrCode className="h-5 w-5 text-[#9E2A55]" />
                <span className="text-sm font-bold text-[#24181E]">UPI QR Payment</span>
                <span className="text-[11px] text-[#75616B]">Scan &amp; submit UTR</span>
              </button>
            )}
            {settings.enable_cod && (
              <button
                type="button"
                onClick={() => setPaymentMethod("cod")}
                className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition cursor-pointer ${
                  paymentMethod === "cod"
                    ? "border-[#D94B7F] bg-[#FCEEF3]/60 ring-1 ring-[#D94B7F]"
                    : "border-[#CFD5DC] hover:border-[#F0B4CA]"
                }`}
              >
                <Truck className="h-5 w-5 text-[#9E2A55]" />
                <span className="text-sm font-bold text-[#24181E]">Cash on Delivery</span>
                <span className="text-[11px] text-[#75616B]">Pay when delivered</span>
              </button>
            )}
            {settings.enable_pay_at_store && (
              <button
                type="button"
                onClick={() => setPaymentMethod("pay_at_store")}
                className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition cursor-pointer ${
                  paymentMethod === "pay_at_store"
                    ? "border-[#D94B7F] bg-[#FCEEF3]/60 ring-1 ring-[#D94B7F]"
                    : "border-[#CFD5DC] hover:border-[#F0B4CA]"
                }`}
              >
                <Store className="h-5 w-5 text-[#9E2A55]" />
                <span className="text-sm font-bold text-[#24181E]">Pay at Store</span>
                <span className="text-[11px] text-[#75616B]">Zero delivery fee</span>
              </button>
            )}
          </div>

          {paymentMethod === "upi_qr" && (
            <div className="mt-6 rounded-2xl border border-[#F0B4CA] bg-[#FFF8FA] p-5">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                {qrData?.qrUrl && (
                  <div className="shrink-0 rounded-2xl border border-[#E4E7EB] bg-white p-3 text-center">
                    <img src={qrData.qrUrl} alt="UPI Payment QR" className="mx-auto h-44 w-44 object-contain" />
                    <p className="mt-2 text-xs font-bold text-[#24181E]">{formatINR(grandTotal, true)}</p>
                  </div>
                )}
                <div className="flex-1 space-y-3 text-sm">
                  <p className="font-bold text-[#9E2A55]">Scan with any UPI App (GPay / PhonePe / Paytm)</p>
                  <p className="text-xs text-[#4A3740]">
                    UPI ID: <span className="font-mono font-semibold">{settings.upi_id}</span>
                    <br />
                    Account Name: <span className="font-semibold">{settings.upi_account_name}</span>
                  </p>
                  <div>
                    <Label htmlFor="upi-ref">Transaction Reference / UTR Number</Label>
                    <Input
                      id="upi-ref"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      placeholder="e.g. 436123456789"
                    />
                  </div>
                  <div>
                    <Label htmlFor="upi-ss">Upload Payment Screenshot (optional if UTR entered)</Label>
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="upi-ss"
                        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#CFD5DC] bg-white px-4 text-xs font-semibold text-[#4A3740] hover:border-[#D94B7F]"
                      >
                        {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                        {screenshotUrl ? "Replace Screenshot" : "Choose Image"}
                      </label>
                      <input id="upi-ss" type="file" accept="image/*" className="hidden" onChange={handleUploadScreenshot} />
                      {screenshotUrl && (
                        <span className="text-xs font-semibold text-emerald-700">Uploaded ✓</span>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-amber-800">
                    Note: Your order will remain <strong>Verification Pending</strong> until our store manually verifies the transfer.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Summary */}
      <aside className="h-fit rounded-3xl border border-[#F0B4CA]/60 bg-[#FFF8FA] p-6">
        <h2 className="font-display mb-4 text-2xl font-semibold text-[#24181E]">Your Order</h2>
        <div className="max-h-72 space-y-3 overflow-y-auto border-b border-[#F0B4CA]/40 pb-4">
          {items.map((item) => (
            <div key={`${item.productId}-${item.variantId || "b"}`} className="flex items-center gap-3">
              <img src={item.imageUrl} alt={item.name} className="h-12 w-12 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#24181E]">{item.name}</p>
                <p className="text-[11px] text-[#75616B]">Qty: {item.quantity}</p>
              </div>
              <p className="text-xs font-bold tabular-nums">{formatINR(item.pricePaise * item.quantity)}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-[#75616B]">Subtotal</span>
            <span className="tabular-nums font-medium">{formatINR(subtotalPaise, true)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#75616B]">Delivery</span>
            <span className="tabular-nums font-medium">
              {delivery === 0 ? "FREE" : formatINR(delivery, true)}
            </span>
          </div>
          <div className="flex justify-between border-t border-[#F0B4CA]/50 pt-3 text-base font-bold text-[#9E2A55]">
            <span>Grand Total</span>
            <span className="tabular-nums">{formatINR(grandTotal, true)}</span>
          </div>
        </div>

        <Button type="submit" size="lg" disabled={submitting} className="mt-6 w-full">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {paymentMethod === "upi_qr" ? "Submit Order for Verification" : "Place Order"}
        </Button>
      </aside>
    </form>
  );
}
