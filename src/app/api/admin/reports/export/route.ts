import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { computeDashboardMetrics, type DateRangePreset } from "@/lib/db/analytics";
import { db } from "@/lib/db";
import { paiseToRupees } from "@/lib/money";
import { safeCsvCell, formatDateTime } from "@/lib/utils";

export async function GET(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "sales";
  const format = searchParams.get("format") === "csv" ? "csv" : "xlsx";
  const range = (searchParams.get("range") || "month") as DateRangePreset;
  const start = searchParams.get("start");
  const end = searchParams.get("end");

  const metrics = await computeDashboardMetrics(range, start, end);
  let headers: string[] = [];
  let dataRows: (string | number)[][] = [];

  if (type === "inventory") {
    const products = await db.listProducts();
    headers = ["Product", "SKU", "Category", "Stock Qty", "Min Stock", "Cost (INR)", "Selling (INR)", "Stock Value (INR)"];
    dataRows = products.map((p) => [
      p.name,
      p.sku,
      p.category?.name || "-",
      p.stock_qty,
      p.min_stock_qty,
      paiseToRupees(p.purchase_price_paise),
      paiseToRupees(p.price_paise),
      paiseToRupees(p.purchase_price_paise * p.stock_qty),
    ]);
  } else if (type === "gst") {
    headers = ["GST Rate %", "Taxable Value (INR)", "GST Amount (INR)", "Gross Sales (INR)"];
    dataRows = metrics.gstSummary.map((g) => [
      g.gstPercent,
      paiseToRupees(g.taxablePaise),
      paiseToRupees(g.gstPaise),
      paiseToRupees(g.grossPaise),
    ]);
  } else if (type === "products") {
    headers = ["Product", "SKU", "Units Sold", "Revenue (INR)"];
    dataRows = metrics.charts.bestSellingProducts.map((p) => [p.name, p.sku, p.units, p.revenue]);
  } else if (type === "categories") {
    headers = ["Category", "Units Sold", "Revenue (INR)"];
    dataRows = metrics.charts.salesByCategory.map((c) => [c.name, c.units, c.revenue]);
  } else if (type === "customers") {
    const customers = await db.listCustomers();
    const orders = await db.listOrders();
    headers = ["Name", "Email", "Phone", "City", "Orders", "Total Spent (INR)"];
    dataRows = customers.map((c) => {
      const co = orders.filter((o) => o.customer_id === c.id && o.order_status !== "cancelled");
      return [
        c.name,
        c.email || "-",
        c.phone || "-",
        c.city || "-",
        co.length,
        paiseToRupees(co.reduce((s, o) => s + o.total_paise, 0)),
      ];
    });
  } else if (type === "returns") {
    headers = ["Return #", "Order #", "Reason", "Refund Method", "Refund (INR)", "Restocked", "Date"];
    dataRows = metrics.returnsSummary.records.map((r) => [
      r.return_number,
      r.order_number || "-",
      r.reason,
      r.refund_method,
      paiseToRupees(r.refund_amount_paise),
      r.restock_items ? "Yes" : "No",
      formatDateTime(r.created_at),
    ]);
  } else if (type === "payments") {
    headers = ["Payment Method", "Orders", "Amount (INR)"];
    dataRows = metrics.charts.paymentMethods.map((m) => [m.method, m.count, m.amount]);
  } else {
    const orders = await db.listOrders();
    headers = ["Order #", "Channel", "Customer", "Phone", "Status", "Payment Method", "Payment Status", "Subtotal (INR)", "Discount (INR)", "GST (INR)", "Delivery (INR)", "Total (INR)", "Date"];
    dataRows = orders.map((o) => [
      o.order_number,
      o.channel.toUpperCase(),
      o.customer_name,
      o.customer_phone || "-",
      o.order_status,
      o.payment_method,
      o.payment_status,
      paiseToRupees(o.subtotal_paise),
      paiseToRupees(o.discount_paise),
      paiseToRupees(o.gst_paise),
      paiseToRupees(o.delivery_charge_paise),
      paiseToRupees(o.total_paise),
      formatDateTime(o.created_at),
    ]);
  }

  if (format === "csv") {
    const csv = [headers.map(safeCsvCell).join(","), ...dataRows.map((r) => r.map(safeCsvCell).join(","))].join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="nila-${type}-report.csv"`,
      },
    });
  }

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(type.toUpperCase());
  ws.addRow(headers);
  ws.getRow(1).font = { bold: true };
  dataRows.forEach((r) => ws.addRow(r));
  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="nila-${type}-report.xlsx"`,
    },
  });
}
