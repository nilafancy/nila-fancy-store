"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, MessageCircle, Printer, Share2 } from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatINR } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";
import {
  buildWhatsAppBillMessage,
  buildWhatsAppBillUrl,
  normalizeWhatsAppPhone,
} from "@/lib/whatsapp";
import type { Order, StoreSettings } from "@/lib/types";

type ReceiptFormat = "58mm" | "80mm" | "a4";

export function InvoiceViewer({
  order,
  settings,
  defaultFormat = "80mm",
  showWhatsAppShare = false,
}: {
  order: Order;
  settings: StoreSettings;
  defaultFormat?: ReceiptFormat;
  showWhatsAppShare?: boolean;
}) {
  const [format, setFormat] = useState<ReceiptFormat>(defaultFormat);
  const [waPhone, setWaPhone] = useState(order.customer_phone || "");
  const [copied, setCopied] = useState(false);
  const [canSharePdf, setCanSharePdf] = useState(false);
  const phoneInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setWaPhone(order.customer_phone || "");
  }, [order.id, order.customer_phone]);

  useEffect(() => {
    if (typeof navigator !== "undefined" && typeof navigator.canShare === "function") {
      try {
        const probe = new File([""], "bill.pdf", { type: "application/pdf" });
        setCanSharePdf(navigator.canShare({ files: [probe] }));
      } catch {
        setCanSharePdf(false);
      }
    }
  }, []);

  const buildPdfDoc = () => {
    const doc = new jsPDF({
      unit: "mm",
      format: format === "a4" ? "a4" : [format === "58mm" ? 58 : 80, 210],
    });
    const isThermal = format !== "a4";
    const margin = isThermal ? 4 : 14;
    const width = doc.internal.pageSize.getWidth();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(isThermal ? 11 : 18);
    doc.text(settings.store_name || "NILA FANCY STORE", width / 2, isThermal ? 10 : 20, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(isThermal ? 7 : 9);
    const addrLines = doc.splitTextToSize(settings.address || "", width - margin * 2);
    doc.text(addrLines, width / 2, isThermal ? 14 : 26, { align: "center" });
    let y = isThermal ? 14 + addrLines.length * 3 + 2 : 34;

    doc.text(`Ph: ${settings.phone || ""}`, width / 2, y, { align: "center" });
    y += isThermal ? 4 : 5;
    if (settings.gst_number) {
      doc.text(`GSTIN: ${settings.gst_number}`, width / 2, y, { align: "center" });
      y += isThermal ? 4 : 6;
    }

    doc.line(margin, y, width - margin, y);
    y += 5;
    doc.setFontSize(isThermal ? 7 : 9.5);
    doc.text(`Invoice: ${order.invoice?.invoice_number || order.order_number}`, margin, y);
    y += 4;
    doc.text(`Order: ${order.order_number} (${order.channel.toUpperCase()})`, margin, y);
    y += 4;
    doc.text(`Date: ${formatDateTime(order.created_at)}`, margin, y);
    y += 4;
    doc.text(`Customer: ${order.customer_name}`, margin, y);
    y += 4;
    if (order.customer_phone) {
      doc.text(`Phone: ${order.customer_phone}`, margin, y);
      y += 4;
    }

    const body = (order.items || []).map((i) => [
      i.product_name.slice(0, isThermal ? 16 : 45),
      String(i.quantity),
      `Rs.${(i.unit_price_paise / 100).toFixed(2)}`,
      `Rs.${(i.total_paise / 100).toFixed(2)}`,
    ]);

    autoTable(doc, {
      startY: y,
      head: [["Item", "Qty", "Rate", "Amt"]],
      body,
      theme: isThermal ? "plain" : "grid",
      margin: { left: margin, right: margin },
      styles: { fontSize: isThermal ? 6.5 : 9, cellPadding: isThermal ? 1 : 2.5 },
      headStyles: { fillColor: isThermal ? [255, 255, 255] : [217, 75, 127], textColor: isThermal ? 20 : 255 },
    });

    const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || y + 20;
    let ty = finalY + 6;
    doc.setFontSize(isThermal ? 7.5 : 10);
    doc.text(`Subtotal: Rs.${(order.subtotal_paise / 100).toFixed(2)}`, width - margin, ty, { align: "right" });
    ty += 4.5;
    if (order.discount_paise > 0) {
      doc.text(`Discount: -Rs.${(order.discount_paise / 100).toFixed(2)}`, width - margin, ty, { align: "right" });
      ty += 4.5;
    }
    doc.text(`Incl. GST: Rs.${(order.gst_paise / 100).toFixed(2)}`, width - margin, ty, { align: "right" });
    ty += 4.5;
    if (order.delivery_charge_paise > 0) {
      doc.text(`Delivery: Rs.${(order.delivery_charge_paise / 100).toFixed(2)}`, width - margin, ty, { align: "right" });
      ty += 4.5;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(isThermal ? 9 : 12);
    doc.text(`TOTAL: Rs.${(order.total_paise / 100).toFixed(2)}`, width - margin, ty + 1, { align: "right" });
    ty += 7;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(isThermal ? 7 : 9);
    doc.text(`Payment: ${order.payment_method.toUpperCase()} (${order.payment_status})`, margin, ty);
    ty += 6;
    doc.text("Thank you for shopping with NILA FANCY STORE!", width / 2, ty, { align: "center" });

    return doc;
  };

  const pdfFilename = `${order.invoice?.invoice_number || order.order_number}-${format}.pdf`;

  const handleDownloadPdf = () => {
    const doc = buildPdfDoc();
    doc.save(pdfFilename);
  };

  const handleSendWhatsApp = () => {
    const normalized = normalizeWhatsAppPhone(waPhone);
    if (!normalized) {
      toast.error("Enter a valid customer mobile number (10+ digits) to send on WhatsApp.");
      phoneInputRef.current?.focus();
      return;
    }
    const orderForMessage: Order = { ...order, customer_phone: waPhone.trim() || order.customer_phone };
    const message = buildWhatsAppBillMessage(orderForMessage, settings);
    const url = buildWhatsAppBillUrl(normalized, message);
    window.open(url, "_blank", "noopener,noreferrer");
    toast.success(`Opening WhatsApp bill for ${waPhone.trim()}...`);
  };

  const handleCopyBillText = async () => {
    const orderForMessage: Order = { ...order, customer_phone: waPhone.trim() || order.customer_phone };
    const message = buildWhatsAppBillMessage(orderForMessage, settings);
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      toast.success("Bill copy text copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy bill text.");
    }
  };

  const handleSharePdf = async () => {
    try {
      const doc = buildPdfDoc();
      const blob = doc.output("blob");
      const file = new File([blob], pdfFilename, { type: "application/pdf" });
      const message = buildWhatsAppBillMessage(order, settings);
      await navigator.share({
        title: `${settings.store_name || "NILA FANCY STORE"} Bill`,
        text: message,
        files: [file],
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      toast.error("Could not share PDF on this device.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="no-print space-y-2.5 rounded-2xl border border-[#E4E7EB] bg-[#FFF8FA] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["58mm", "80mm", "a4"] as ReceiptFormat[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase transition cursor-pointer ${
                  format === f
                    ? "bg-[#D94B7F] text-white"
                    : "bg-white text-[#4A3740] border border-[#CFD5DC] hover:border-[#D94B7F]"
                }`}
              >
                {f === "a4" ? "A4 Invoice" : `${f} Thermal`}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print
            </Button>
            <Button size="sm" onClick={handleDownloadPdf}>
              <Download className="h-3.5 w-3.5" /> Download PDF
            </Button>
          </div>
        </div>

        {showWhatsAppShare && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[#F0B4CA]/50 pt-2.5">
            <div className="flex min-w-[200px] flex-1 items-center gap-2">
              <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600" />
              <Input
                ref={phoneInputRef}
                type="tel"
                value={waPhone}
                onChange={(e) => setWaPhone(e.target.value)}
                placeholder="Customer WhatsApp # (e.g. 9876543210)"
                className="h-9 bg-white text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={handleSendWhatsApp}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Send via WhatsApp
              </Button>
              {canSharePdf && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleSharePdf}
                  className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                >
                  <Share2 className="h-3.5 w-3.5" /> Share PDF
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCopyBillText}
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy Text"}
              </Button>
            </div>
            <p className="w-full text-[10px] text-[#75616B]">
              10-digit Indian numbers automatically use +91. Sends the full print-copy bill summary on WhatsApp (use Download PDF or Share PDF to attach the PDF copy).
            </p>
          </div>
        )}
      </div>

      <div className="flex justify-center overflow-x-auto py-2">
        <div
          id="nila-printable-invoice"
          className={`rounded-xl border border-[#CFD5DC] bg-white text-[#24181E] shadow-sm ${
            format === "58mm"
              ? "w-[236px] p-3 text-[10px] font-mono"
              : format === "80mm"
                ? "w-[324px] p-4 text-[11px] font-mono"
                : "w-full max-w-[740px] p-8 text-sm font-sans"
          }`}
        >
          {/* Header */}
          <div className={`text-center ${format === "a4" ? "mb-6 border-b border-[#E4E7EB] pb-5" : "mb-3 border-b border-dashed border-[#A9B2BC] pb-2.5"}`}>
            <h2 className={`font-bold tracking-wider text-[#24181E] ${format === "a4" ? "font-display text-3xl text-[#9E2A55]" : "text-sm"}`}>
              {settings.store_name || "NILA FANCY STORE"}
            </h2>
            <p className="mt-0.5 text-[10px] leading-snug text-[#75616B]">{settings.address}</p>
            <p className="text-[10px] text-[#75616B]">Ph: {settings.phone}</p>
            {settings.gst_number && (
              <p className="text-[10px] font-semibold text-[#4A3740]">GSTIN: {settings.gst_number}</p>
            )}
          </div>

          {/* Meta */}
          <div className={`mb-3 grid gap-1 ${format === "a4" ? "grid-cols-2 text-xs mb-6" : "text-[10px]"}`}>
            <div>
              <p><span className="font-semibold">Invoice:</span> {order.invoice?.invoice_number || order.order_number}</p>
              <p><span className="font-semibold">Order #:</span> {order.order_number}</p>
              <p><span className="font-semibold">Channel:</span> {order.channel.toUpperCase()}</p>
            </div>
            <div className={format === "a4" ? "text-right" : ""}>
              <p><span className="font-semibold">Date:</span> {formatDateTime(order.created_at)}</p>
              <p><span className="font-semibold">Customer:</span> {order.customer_name}</p>
              {order.customer_phone && <p><span className="font-semibold">Phone:</span> {order.customer_phone}</p>}
            </div>
          </div>

          {/* Line items */}
          <table className="w-full border-collapse">
            <thead>
              <tr className={`border-y ${format === "a4" ? "border-[#D94B7F]/30 bg-[#FCEEF3]/60 text-xs" : "border-dashed border-[#A9B2BC] text-[9.5px]"}`}>
                <th className="py-1.5 pr-2 text-left font-semibold">Item</th>
                <th className="py-1.5 px-1.5 text-center font-semibold whitespace-nowrap">Qty</th>
                <th className="py-1.5 px-1.5 text-right font-semibold whitespace-nowrap">Rate</th>
                <th className="py-1.5 pl-1.5 text-right font-semibold whitespace-nowrap">Total</th>
              </tr>
            </thead>
            <tbody className={format === "a4" ? "divide-y divide-[#E4E7EB] text-xs" : format === "58mm" ? "text-[9px]" : "text-[9.5px]"}>
              {(order.items || []).map((item) => (
                <tr key={item.id} className="align-top">
                  <td className="py-1.5 pr-2">
                    <div className="font-medium leading-tight">{item.product_name}</div>
                    {item.variant_name && <div className="text-[8.5px] text-[#75616B]">{item.variant_name}</div>}
                    {format === "a4" && <div className="text-[10px] text-[#9A8790]">SKU: {item.sku} • GST {item.gst_percent}%</div>}
                  </td>
                  <td className="py-1.5 px-1.5 text-center tabular-nums whitespace-nowrap">{item.quantity}</td>
                  <td className="py-1.5 px-1.5 text-right tabular-nums whitespace-nowrap">{formatINR(item.unit_price_paise, format === "a4")}</td>
                  <td className="py-1.5 pl-1.5 text-right font-medium tabular-nums whitespace-nowrap">{formatINR(item.total_paise, format === "a4")}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className={`mt-3 space-y-1 border-t pt-2.5 ${format === "a4" ? "ml-auto max-w-xs border-[#E4E7EB] text-xs" : "border-dashed border-[#A9B2BC] text-[10px]"}`}>
            <div className="flex justify-between">
              <span className="text-[#75616B]">Subtotal</span>
              <span className="tabular-nums">{formatINR(order.subtotal_paise, true)}</span>
            </div>
            {order.discount_paise > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="tabular-nums">-{formatINR(order.discount_paise, true)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#75616B]">Incl. GST</span>
              <span className="tabular-nums">{formatINR(order.gst_paise, true)}</span>
            </div>
            {order.delivery_charge_paise > 0 && (
              <div className="flex justify-between">
                <span className="text-[#75616B]">Delivery</span>
                <span className="tabular-nums">{formatINR(order.delivery_charge_paise, true)}</span>
              </div>
            )}
            <div className={`flex justify-between border-t pt-1.5 font-bold ${format === "a4" ? "border-[#D94B7F]/30 text-base text-[#9E2A55]" : "border-dashed border-[#A9B2BC] text-xs"}`}>
              <span>Grand Total</span>
              <span className="tabular-nums">{formatINR(order.total_paise, true)}</span>
            </div>
            <div className="flex justify-between pt-1 text-[10px] text-[#75616B]">
              <span>Payment ({order.payment_method.replace(/_/g, " ").toUpperCase()})</span>
              <span className="font-semibold uppercase text-[#24181E]">{order.payment_status.replace(/_/g, " ")}</span>
            </div>
            {order.cash_received_paise != null && order.cash_received_paise > 0 && (
              <>
                <div className="flex justify-between text-[10px]">
                  <span>Cash Received</span>
                  <span className="tabular-nums">{formatINR(order.cash_received_paise, true)}</span>
                </div>
                <div className="flex justify-between text-[10px] font-semibold">
                  <span>Balance Returned</span>
                  <span className="tabular-nums">{formatINR(order.balance_paise || 0, true)}</span>
                </div>
              </>
            )}
          </div>

          <div className={`mt-5 border-t pt-3 text-center text-[10px] text-[#75616B] ${format === "a4" ? "border-[#E4E7EB]" : "border-dashed border-[#A9B2BC]"}`}>
            <p className="font-semibold text-[#24181E]">Thank you for shopping with {settings.store_name}!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
