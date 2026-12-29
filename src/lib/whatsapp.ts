import { formatINR } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";
import type { Order, StoreSettings } from "@/lib/types";

/**
 * Normalize a collected phone number into digits suitable for wa.me links.
 * Defaults 10-digit numbers (and 0-prefixed 11-digit numbers) to India (+91).
 */
export function normalizeWhatsAppPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10) {
    digits = `91${digits}`;
  }
  if (digits.length < 10 || digits.length > 15) {
    return null;
  }
  return digits;
}

export function buildWhatsAppBillMessage(order: Order, settings: StoreSettings): string {
  const storeName = settings.store_name || "NILA FANCY STORE";
  const invoiceNo = order.invoice?.invoice_number || order.order_number;
  const divider = "────────────────────";
  const lines: string[] = [];

  lines.push(`*${storeName}*`);
  if (settings.address) lines.push(settings.address);
  const contactParts: string[] = [];
  if (settings.phone) contactParts.push(`Ph: ${settings.phone}`);
  if (settings.gst_number) contactParts.push(`GSTIN: ${settings.gst_number}`);
  if (contactParts.length > 0) lines.push(contactParts.join(" | "));

  lines.push(divider);
  lines.push(`*TAX INVOICE (BILL COPY)*`);
  lines.push(`Invoice: ${invoiceNo}`);
  lines.push(`Order #: ${order.order_number} (${order.channel.toUpperCase()})`);
  lines.push(`Date: ${formatDateTime(order.created_at)}`);
  lines.push(
    `Customer: ${order.customer_name}${order.customer_phone ? ` (${order.customer_phone})` : ""}`
  );
  lines.push(divider);

  lines.push(`*Items:*`);
  (order.items || []).forEach((item, idx) => {
    const label = item.variant_name
      ? `${item.product_name} (${item.variant_name})`
      : item.product_name;
    lines.push(`${idx + 1}. ${label}`);
    lines.push(
      `   ${item.quantity} × ${formatINR(item.unit_price_paise, true)} = ${formatINR(item.total_paise, true)}`
    );
  });

  lines.push(divider);
  lines.push(`Subtotal: ${formatINR(order.subtotal_paise, true)}`);
  if (order.discount_paise > 0) {
    lines.push(`Discount: -${formatINR(order.discount_paise, true)}`);
  }
  lines.push(`Incl. GST: ${formatINR(order.gst_paise, true)}`);
  if (order.delivery_charge_paise > 0) {
    lines.push(`Delivery: ${formatINR(order.delivery_charge_paise, true)}`);
  }
  lines.push(`*Grand Total: ${formatINR(order.total_paise, true)}*`);
  lines.push(
    `Payment: ${order.payment_method.replace(/_/g, " ").toUpperCase()} (${order.payment_status.replace(/_/g, " ").toUpperCase()})`
  );
  if (order.cash_received_paise != null && order.cash_received_paise > 0) {
    lines.push(`Cash Received: ${formatINR(order.cash_received_paise, true)}`);
    lines.push(`Balance Returned: ${formatINR(order.balance_paise || 0, true)}`);
  }

  lines.push(divider);
  lines.push(`Thank you for shopping with *${storeName}*!`);
  if (settings.tagline) {
    lines.push(settings.tagline);
  }

  return lines.join("\n");
}

export function buildWhatsAppBillUrl(phoneDigits: string, message: string): string {
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`;
}
