"use client";

import React, { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/money";
import type { DashboardMetrics, DateRangePreset } from "@/lib/db/analytics";

const REPORT_CARDS = [
  { key: "sales", title: "Sales Report (Daily/Weekly/Monthly/Annual)", exportType: "sales" },
  { key: "products", title: "Product Sales Report", exportType: "products" },
  { key: "categories", title: "Category Sales Report", exportType: "categories" },
  { key: "gst", title: "GST Tax Summary Report", exportType: "gst" },
  { key: "profit", title: "Gross Profit Report", exportType: "sales" },
  { key: "inventory", title: "Inventory Valuation Report", exportType: "inventory" },
  { key: "customers", title: "Customer Spend Report", exportType: "customers" },
  { key: "payments", title: "Payment Method Report", exportType: "payments" },
  { key: "returns", title: "Returns & Refunds Report", exportType: "returns" },
];

export function ReportsAdminClient() {
  const [range, setRange] = useState<DateRangePreset>("month");
  const [data, setData] = useState<DashboardMetrics | null>(null);

  useEffect(() => {
    fetch(`/api/admin/dashboard?range=${range}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  }, [range]);

  const downloadPdfSummary = () => {
    if (!data) return;
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("NILA FANCY STORE — Business Report", 14, 18);
    doc.setFontSize(10);
    doc.text(`Range: ${range.toUpperCase()} | Generated: ${new Date().toLocaleString("en-IN")}`, 14, 25);

    autoTable(doc, {
      startY: 32,
      head: [["Metric", "Value"]],
      body: [
        ["Total Revenue (All Time)", `Rs. ${(data.kpis.totalRevenuePaise / 100).toFixed(2)}`],
        ["Selected Range Revenue", `Rs. ${(data.kpis.rangeRevenuePaise / 100).toFixed(2)}`],
        ["Estimated Gross Profit", `Rs. ${(data.kpis.estimatedGrossProfitPaise / 100).toFixed(2)}`],
        ["Total Orders", String(data.kpis.totalOrders)],
        ["Online / POS Orders", `${data.kpis.onlineOrders} / ${data.kpis.posOrders}`],
        ["Inventory Valuation", `Rs. ${(data.kpis.totalInventoryValuePaise / 100).toFixed(2)}`],
        ["Total Refunds / Returns", `Rs. ${(data.kpis.totalReturnsPaise / 100).toFixed(2)}`],
      ],
      headStyles: { fillColor: [217, 75, 127] },
    });

    if (data.gstSummary.length > 0) {
      const y = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 100;
      autoTable(doc, {
        startY: y + 10,
        head: [["GST %", "Taxable (INR)", "GST (INR)", "Gross (INR)"]],
        body: data.gstSummary.map((g) => [
          `${g.gstPercent}%`,
          (g.taxablePaise / 100).toFixed(2),
          (g.gstPaise / 100).toFixed(2),
          (g.grossPaise / 100).toFixed(2),
        ]),
        headStyles: { fillColor: [158, 42, 85] },
      });
    }

    doc.save(`nila-fancy-store-report-${range}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#24181E]">Reports &amp; Exports</h1>
          <p className="text-xs text-[#75616B]">Export live database reports to Excel (.xlsx), CSV, and PDF.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["today", "week", "month", "year"] as DateRangePreset[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                range === r ? "bg-[#D94B7F] text-white" : "border border-[#CFD5DC] bg-white text-[#4A3740]"
              }`}
            >
              {r}
            </button>
          ))}
          <Button size="sm" onClick={downloadPdfSummary}>
            <FileText className="h-3.5 w-3.5" /> Download Full PDF
          </Button>
        </div>
      </div>

      {/* GST & Profit Live Summary */}
      {data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E4E7EB] bg-white p-4">
            <p className="text-[11px] uppercase text-[#75616B]">Range Revenue</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#9E2A55]">{formatINR(data.kpis.rangeRevenuePaise, true)}</p>
          </div>
          <div className="rounded-2xl border border-[#E4E7EB] bg-white p-4">
            <p className="text-[11px] uppercase text-[#75616B]">Est. Gross Profit</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">{formatINR(data.kpis.estimatedGrossProfitPaise, true)}</p>
          </div>
          <div className="rounded-2xl border border-[#E4E7EB] bg-white p-4">
            <p className="text-[11px] uppercase text-[#75616B]">Total Returns</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-rose-600">{formatINR(data.kpis.totalReturnsPaise, true)}</p>
          </div>
          <div className="rounded-2xl border border-[#E4E7EB] bg-white p-4">
            <p className="text-[11px] uppercase text-[#75616B]">Inventory Cost Value</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#24181E]">{formatINR(data.kpis.totalInventoryValuePaise, true)}</p>
          </div>
        </div>
      )}

      {/* Export Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {REPORT_CARDS.map((card) => (
          <div key={card.key} className="flex flex-col justify-between rounded-2xl border border-[#E4E7EB] bg-white p-5">
            <h2 className="text-sm font-bold text-[#24181E]">{card.title}</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="blush" onClick={() => window.location.assign(`/api/admin/reports/export?type=${card.exportType}&format=xlsx&range=${range}`)}>
                <Download className="h-3.5 w-3.5" /> Excel
              </Button>
              <Button size="sm" variant="outline" onClick={() => window.location.assign(`/api/admin/reports/export?type=${card.exportType}&format=csv&range=${range}`)}>
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
              <Button size="sm" variant="outline" onClick={downloadPdfSummary}>PDF</Button>
            </div>
          </div>
        ))}
      </div>

      {/* GST Table */}
      <div className="rounded-2xl border border-[#E4E7EB] bg-white p-5">
        <h2 className="mb-3 text-sm font-bold text-[#24181E]">GST Breakdown ({range.toUpperCase()})</h2>
        {!data || data.gstSummary.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#9A8790]">No taxable sales recorded in this range.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E4E7EB] text-[10px] uppercase text-[#75616B]">
              <tr>
                <th className="py-2">GST Rate</th>
                <th className="py-2 text-right">Taxable Value</th>
                <th className="py-2 text-right">GST Amount</th>
                <th className="py-2 text-right">Gross Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F5]">
              {data.gstSummary.map((g) => (
                <tr key={g.gstPercent}>
                  <td className="py-2.5 font-bold">{g.gstPercent}%</td>
                  <td className="py-2.5 text-right tabular-nums">{formatINR(g.taxablePaise, true)}</td>
                  <td className="py-2.5 text-right tabular-nums text-[#9E2A55] font-semibold">{formatINR(g.gstPaise, true)}</td>
                  <td className="py-2.5 text-right tabular-nums font-bold">{formatINR(g.grossPaise, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
