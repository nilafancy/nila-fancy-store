import {
  endOfDay,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
} from "date-fns";
import { db } from "./index";
import type { Order, Product, ReturnRecord } from "../types";

export type DateRangePreset =
  | "today"
  | "yesterday"
  | "week"
  | "month"
  | "year"
  | "custom";

export function resolveDateRange(
  preset: DateRangePreset,
  customStart?: string | null,
  customEnd?: string | null
): { start: Date; end: Date } {
  const now = new Date();
  switch (preset) {
    case "today":
      return { start: startOfDay(now), end: endOfDay(now) };
    case "yesterday": {
      const y = subDays(now, 1);
      return { start: startOfDay(y), end: endOfDay(y) };
    }
    case "week":
      return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfDay(now) };
    case "month":
      return { start: startOfMonth(now), end: endOfDay(now) };
    case "year":
      return { start: startOfYear(now), end: endOfDay(now) };
    case "custom": {
      const start = customStart ? startOfDay(new Date(customStart)) : startOfMonth(now);
      const end = customEnd ? endOfDay(new Date(customEnd)) : endOfDay(now);
      return { start, end };
    }
    default:
      return { start: startOfMonth(now), end: endOfDay(now) };
  }
}

function isRevenueOrder(o: Order): boolean {
  return o.order_status !== "cancelled" && o.order_status !== "returned";
}

function orderInRange(o: Order, start: Date, end: Date): boolean {
  const t = new Date(o.created_at).getTime();
  return t >= start.getTime() && t <= end.getTime();
}

export interface DashboardMetrics {
  kpis: {
    totalRevenuePaise: number;
    rangeRevenuePaise: number;
    todayRevenuePaise: number;
    monthlyRevenuePaise: number;
    totalOrders: number;
    rangeOrders: number;
    onlineOrders: number;
    posOrders: number;
    pendingVerification: number;
    totalProducts: number;
    totalCustomers: number;
    totalInventoryValuePaise: number;
    lowStockCount: number;
    estimatedGrossProfitPaise: number;
    totalReturnsPaise: number;
  };
  charts: {
    dailyRevenue: { date: string; online: number; pos: number; total: number }[];
    monthlyRevenue: { month: string; revenue: number; orders: number }[];
    salesByCategory: { name: string; revenue: number; units: number }[];
    onlineVsOffline: { name: string; revenue: number; orders: number }[];
    bestSellingProducts: { name: string; sku: string; units: number; revenue: number }[];
    paymentMethods: { method: string; amount: number; count: number }[];
  };
  lowStockProducts: Product[];
  recentOrders: Order[];
  gstSummary: { gstPercent: number; taxablePaise: number; gstPaise: number; grossPaise: number }[];
  returnsSummary: { count: number; totalRefundPaise: number; records: ReturnRecord[] };
}

export async function computeDashboardMetrics(
  preset: DateRangePreset = "month",
  customStart?: string | null,
  customEnd?: string | null
): Promise<DashboardMetrics> {
  const [orders, products, customers, categories, returns] = await Promise.all([
    db.listOrders(),
    db.listProducts(),
    db.listCustomers(),
    db.listCategories(),
    db.listReturns(),
  ]);

  const { start, end } = resolveDateRange(preset, customStart, customEnd);
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const monthStart = startOfMonth(now);

  const revenueOrders = orders.filter(isRevenueOrder);
  const rangeOrdersList = orders.filter((o) => orderInRange(o, start, end));
  const rangeRevenueOrders = rangeOrdersList.filter(isRevenueOrder);

  const totalRevenuePaise = revenueOrders.reduce((s, o) => s + o.total_paise, 0);
  const rangeRevenuePaise = rangeRevenueOrders.reduce((s, o) => s + o.total_paise, 0);
  const todayRevenuePaise = revenueOrders
    .filter((o) => orderInRange(o, todayStart, todayEnd))
    .reduce((s, o) => s + o.total_paise, 0);
  const monthlyRevenuePaise = revenueOrders
    .filter((o) => orderInRange(o, monthStart, todayEnd))
    .reduce((s, o) => s + o.total_paise, 0);

  const onlineOrders = orders.filter((o) => o.channel === "online").length;
  const posOrders = orders.filter((o) => o.channel === "pos").length;
  const pendingVerification = orders.filter((o) => o.payment_status === "verification_pending").length;

  const totalInventoryValuePaise = products.reduce(
    (s, p) => s + p.purchase_price_paise * p.stock_qty,
    0
  );
  const lowStockProducts = products.filter((p) => p.stock_qty <= p.min_stock_qty);

  // Gross profit estimate on range revenue orders: (revenue - delivery - GST) - cost of goods sold
  let estimatedGrossProfitPaise = 0;
  const catMap = new Map<string, string>();
  categories.forEach((c) => catMap.set(c.id, c.name));
  const productCatMap = new Map<string, string>();
  products.forEach((p) => {
    productCatMap.set(p.id, (p.category_id && catMap.get(p.category_id)) || "Uncategorized");
  });

  const salesByCatMap = new Map<string, { revenue: number; units: number }>();
  const bestProdMap = new Map<string, { name: string; sku: string; units: number; revenue: number }>();
  const gstMap = new Map<number, { taxablePaise: number; gstPaise: number; grossPaise: number }>();

  for (const o of rangeRevenueOrders) {
    let orderCost = 0;
    for (const item of o.items || []) {
      orderCost += (item.unit_cost_paise || 0) * item.quantity;
      const catName = (item.product_id && productCatMap.get(item.product_id)) || "Other";
      const curCat = salesByCatMap.get(catName) || { revenue: 0, units: 0 };
      curCat.revenue += item.total_paise;
      curCat.units += item.quantity;
      salesByCatMap.set(catName, curCat);

      const pKey = item.sku || item.product_name;
      const curProd = bestProdMap.get(pKey) || { name: item.product_name, sku: item.sku, units: 0, revenue: 0 };
      curProd.units += item.quantity;
      curProd.revenue += item.total_paise;
      bestProdMap.set(pKey, curProd);

      const rate = Number(item.gst_percent || 0);
      const curGst = gstMap.get(rate) || { taxablePaise: 0, gstPaise: 0, grossPaise: 0 };
      curGst.grossPaise += item.total_paise;
      curGst.gstPaise += item.gst_paise || 0;
      curGst.taxablePaise += Math.max(0, item.total_paise - (item.gst_paise || 0));
      gstMap.set(rate, curGst);
    }
    const netProductRev = o.subtotal_paise - o.discount_paise;
    estimatedGrossProfitPaise += netProductRev - orderCost;
  }

  // Daily revenue (last 14 days)
  const dailyMap = new Map<string, { online: number; pos: number; total: number }>();
  for (let i = 13; i >= 0; i--) {
    const key = format(subDays(now, i), "dd MMM");
    dailyMap.set(key, { online: 0, pos: 0, total: 0 });
  }
  for (const o of revenueOrders) {
    const key = format(new Date(o.created_at), "dd MMM");
    if (dailyMap.has(key)) {
      const entry = dailyMap.get(key)!;
      if (o.channel === "online") entry.online += o.total_paise;
      else entry.pos += o.total_paise;
      entry.total += o.total_paise;
    }
  }

  // Monthly revenue (last 6 months)
  const monthlyMap = new Map<string, { revenue: number; orders: number }>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    monthlyMap.set(format(d, "MMM yy"), { revenue: 0, orders: 0 });
  }
  for (const o of revenueOrders) {
    const key = format(new Date(o.created_at), "MMM yy");
    if (monthlyMap.has(key)) {
      const entry = monthlyMap.get(key)!;
      entry.revenue += o.total_paise;
      entry.orders += 1;
    }
  }

  // Online vs Offline in selected range
  const onlineRange = rangeRevenueOrders.filter((o) => o.channel === "online");
  const posRange = rangeRevenueOrders.filter((o) => o.channel === "pos");

  // Payment methods in selected range
  const payMap = new Map<string, { amount: number; count: number }>();
  const labelMap: Record<string, string> = {
    upi_qr: "UPI QR",
    upi: "UPI (POS)",
    cod: "Cash on Delivery",
    pay_at_store: "Pay at Store",
    cash: "Cash (POS)",
    split: "Split (Cash+UPI)",
  };
  for (const o of rangeRevenueOrders) {
    const label = labelMap[o.payment_method] || o.payment_method;
    const cur = payMap.get(label) || { amount: 0, count: 0 };
    cur.amount += o.total_paise;
    cur.count += 1;
    payMap.set(label, cur);
  }

  const totalReturnsPaise = returns.reduce((s, r) => s + r.refund_amount_paise, 0);

  return {
    kpis: {
      totalRevenuePaise,
      rangeRevenuePaise,
      todayRevenuePaise,
      monthlyRevenuePaise,
      totalOrders: orders.length,
      rangeOrders: rangeOrdersList.length,
      onlineOrders,
      posOrders,
      pendingVerification,
      totalProducts: products.length,
      totalCustomers: customers.length,
      totalInventoryValuePaise,
      lowStockCount: lowStockProducts.length,
      estimatedGrossProfitPaise,
      totalReturnsPaise,
    },
    charts: {
      dailyRevenue: Array.from(dailyMap.entries()).map(([date, v]) => ({
        date,
        online: Math.round(v.online / 100),
        pos: Math.round(v.pos / 100),
        total: Math.round(v.total / 100),
      })),
      monthlyRevenue: Array.from(monthlyMap.entries()).map(([month, v]) => ({
        month,
        revenue: Math.round(v.revenue / 100),
        orders: v.orders,
      })),
      salesByCategory: Array.from(salesByCatMap.entries())
        .map(([name, v]) => ({ name, revenue: Math.round(v.revenue / 100), units: v.units }))
        .sort((a, b) => b.revenue - a.revenue),
      onlineVsOffline: [
        {
          name: "Online Store",
          revenue: Math.round(onlineRange.reduce((s, o) => s + o.total_paise, 0) / 100),
          orders: onlineRange.length,
        },
        {
          name: "Retail POS",
          revenue: Math.round(posRange.reduce((s, o) => s + o.total_paise, 0) / 100),
          orders: posRange.length,
        },
      ],
      bestSellingProducts: Array.from(bestProdMap.values())
        .map((p) => ({ ...p, revenue: Math.round(p.revenue / 100) }))
        .sort((a, b) => b.units - a.units)
        .slice(0, 8),
      paymentMethods: Array.from(payMap.entries()).map(([method, v]) => ({
        method,
        amount: Math.round(v.amount / 100),
        count: v.count,
      })),
    },
    lowStockProducts: lowStockProducts.slice(0, 10),
    recentOrders: orders.slice(0, 8),
    gstSummary: Array.from(gstMap.entries())
      .map(([gstPercent, v]) => ({ gstPercent, ...v }))
      .sort((a, b) => a.gstPercent - b.gstPercent),
    returnsSummary: {
      count: returns.length,
      totalRefundPaise: totalReturnsPaise,
      records: returns,
    },
  };
}
