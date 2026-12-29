import type { DiscountType } from "./types";

/**
 * Convert rupee amount (e.g. 549.50 or "549.50") to integer paise (54950).
 */
export function rupeesToPaise(rupees: number | string): number {
  const num = typeof rupees === "string" ? parseFloat(rupees) : rupees;
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

/**
 * Convert integer paise (54950) to numeric rupees (549.5).
 */
export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}

/**
 * Format integer paise into Indian Rupee display string (₹1,299.00 or ₹1,299).
 */
export function formatINR(paise: number, showDecimals = false): string {
  const value = (Number.isFinite(paise) ? paise : 0) / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Compute unit selling price after product-level discount in integer paise.
 */
export function getDiscountedPricePaise(
  pricePaise: number,
  discountType: DiscountType,
  discountValue: number
): number {
  if (discountType === "percent" && discountValue > 0) {
    const pct = Math.min(100, Math.max(0, discountValue));
    const discount = Math.round((pricePaise * pct) / 100);
    return Math.max(0, pricePaise - discount);
  }
  if (discountType === "flat" && discountValue > 0) {
    return Math.max(0, pricePaise - Math.round(discountValue));
  }
  return pricePaise;
}

/**
 * Calculate GST component inside a GST-inclusive line total (integer paise).
 * Formula: tax = total - round(total * 100 / (100 + gstPercent))
 */
export function extractInclusiveGstPaise(
  totalPaise: number,
  gstPercent: number
): number {
  if (!gstPercent || gstPercent <= 0 || totalPaise <= 0) return 0;
  const taxable = Math.round((totalPaise * 100) / (100 + gstPercent));
  return Math.max(0, totalPaise - taxable);
}

/**
 * Calculate percentage off badge for display.
 */
export function getDiscountPercentBadge(
  pricePaise: number,
  discountType: DiscountType,
  discountValue: number
): number {
  if (pricePaise <= 0) return 0;
  if (discountType === "percent") return Math.round(discountValue);
  if (discountType === "flat") {
    return Math.min(99, Math.round((discountValue / pricePaise) * 100));
  }
  return 0;
}
