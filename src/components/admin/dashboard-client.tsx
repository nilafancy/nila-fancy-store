"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  IndianRupee,
  Package,
  RefreshCw,
  ShoppingBag,
  Store,
  TrendingUp,
  Users,
  Globe,
  Clock,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/badge";
import { formatINR } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";
import type { DashboardMetrics, DateRangePreset } from "@/lib/db/analytics";

const COLORS = ["#D94B7F", "#9E2A55", "#E37BA4", "#7E8894", "#F0B4CA", "#4A3740"];

const PRESETS: { id: DateRangePreset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
  { id: "year", label: "This Year" },
  { id: "custom", label: "Custom" },
];

export function DashboardClient() {
  const [range, setRange] = useState<DateRangePreset>("month");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [data, setData] = useState<(DashboardMetrics & { system?: { database: string; storage: string } }) | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ range });
      if (range === "custom" && start) qs.set("start", start);
      if (range === "custom" && end) qs.set("end", end);
      const res = await fetch(`/api/admin/dashboard?${qs.toString()}`);
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [range, start, end]);

  useEffect(() => {
    load();
  }, [load]);

  const k = data?.kpis;

  const kpiCards = [
    { label: "Total Revenue", value: formatINR(k?.totalRevenuePaise || 0), icon: IndianRupee, accent: "text-[#9E2A55]" },
    { label: "Today's Revenue", value: formatINR(k?.todayRevenuePaise || 0), icon: TrendingUp, accent: "text-emerald-700" },
    { label: "Monthly Revenue", value: formatINR(k?.monthlyRevenuePaise || 0), icon: IndianRupee, accent: "text-[#D94B7F]" },
    { label: "Total Orders", value: String(k?.totalOrders || 0), icon: ShoppingBag, accent: "text-[#24181E]" },
    { label: "Online Orders", value: String(k?.onlineOrders || 0), icon: Globe, accent: "text-sky-700" },
    { label: "POS Orders", value: String(k?.posOrders || 0), icon: Store, accent: "text-[#9E2A55]" },
    { label: "Total Products", value: String(k?.totalProducts || 0), icon: Package, accent: "text-[#4A3740]" },
    { label: "Total Customers", value: String(k?.totalCustomers || 0), icon: Users, accent: "text-[#4A3740]" },
    { label: "Inventory Value", value: formatINR(k?.totalInventoryValuePaise || 0), icon: Boxes, accent: "text-[#24181E]" },
    { label: "Low Stock Items", value: String(k?.lowStockCount || 0), icon: AlertTriangle, accent: k && k.lowStockCount > 0 ? "text-amber-700" : "text-emerald-700" },
    { label: "Est. Gross Profit", value: formatINR(k?.estimatedGrossProfitPaise || 0), icon: TrendingUp, accent: "text-emerald-700", sub: `Selected range` },
    { label: "Pending UPI Checks", value: String(k?.pendingVerification || 0), icon: Clock, accent: k && k.pendingVerification > 0 ? "text-rose-600" : "text-[#75616B]" },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#24181E]">Business Dashboard</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#75616B]">
            <span>Live metrics from real database records.</span>
            {data?.system && (
              <span className="inline-flex whitespace-nowrap rounded-full border border-[#CFD5DC] bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#4A3740]">
                DB: {data.system.database} • Media: {data.system.storage}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setRange(p.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                range === p.id
                  ? "bg-[#D94B7F] text-white"
                  : "border border-[#CFD5DC] bg-white text-[#4A3740] hover:border-[#D94B7F]"
              }`}
            >
              {p.label}
            </button>
          ))}
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {range === "custom" && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E4E7EB] bg-white p-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#4A3740]">From</span>
            <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="w-40" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#4A3740]">To</span>
            <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="w-40" />
          </div>
          <Button size="sm" onClick={load}>Apply Range</Button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {kpiCards.map(({ label, value, icon: Icon, accent, sub }) => (
          <div
            key={label}
            className="rounded-2xl border border-[#E4E7EB] bg-white p-4 transition hover:border-[#F0B4CA]"
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#75616B]">{label}</p>
              <Icon className={`h-4 w-4 ${accent}`} />
            </div>
            <p className={`mt-2 text-2xl font-bold tabular-nums ${accent}`}>{value}</p>
            {sub && <p className="mt-0.5 text-[10px] text-[#9A8790]">{sub}</p>}
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E4E7EB] bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-[#24181E]">Daily Revenue (Last 14 Days, ₹)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.charts.dailyRevenue || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F3F5" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="online" name="Online" stroke="#D94B7F" fill="#FCEEF3" />
                <Area type="monotone" dataKey="pos" name="POS" stroke="#7E8894" fill="#F1F3F5" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E7EB] bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-[#24181E]">Monthly Revenue (Last 6 Months, ₹)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.charts.monthlyRevenue || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F3F5" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" name="Revenue (₹)" fill="#D94B7F" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E4E7EB] bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-[#24181E]">Sales by Category (₹)</h2>
          {(data?.charts.salesByCategory.length || 0) === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs text-[#9A8790]">No sales recorded in this range yet.</div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data?.charts.salesByCategory} dataKey="revenue" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={80}>
                    {(data?.charts.salesByCategory || []).map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E4E7EB] bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-[#24181E]">Online vs Retail POS (₹)</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.charts.onlineVsOffline || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F3F5" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" name="Revenue (₹)" fill="#9E2A55" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E7EB] bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-[#24181E]">Payment Methods (₹)</h2>
          {(data?.charts.paymentMethods.length || 0) === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs text-[#9A8790]">No payments recorded in this range yet.</div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data?.charts.paymentMethods} dataKey="amount" nameKey="method" cx="50%" cy="50%" outerRadius={80}>
                    {(data?.charts.paymentMethods || []).map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Best Selling + Low Stock + Recent Orders */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E4E7EB] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#24181E]">Best-Selling Products</h2>
            <Link href="/admin/reports" className="text-xs font-semibold text-[#D94B7F] hover:underline">Full Reports</Link>
          </div>
          {(data?.charts.bestSellingProducts.length || 0) === 0 ? (
            <p className="py-10 text-center text-xs text-[#9A8790]">Complete an online or POS order to see top sellers.</p>
          ) : (
            <div className="space-y-2.5">
              {data!.charts.bestSellingProducts.map((p) => (
                <div key={p.sku} className="flex items-center justify-between rounded-xl bg-[#FFF8FA] px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-[#24181E]">{p.name}</p>
                    <p className="text-[10px] text-[#75616B]">{p.sku} • {p.units} units sold</p>
                  </div>
                  <span className="font-bold tabular-nums text-[#9E2A55]">₹{p.revenue.toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E4E7EB] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#24181E]">Low Stock Alerts</h2>
            <Link href="/admin/inventory" className="text-xs font-semibold text-[#D94B7F] hover:underline">Manage Stock</Link>
          </div>
          {(data?.lowStockProducts.length || 0) === 0 ? (
            <p className="py-10 text-center text-xs text-emerald-700">All products are healthy above minimum stock!</p>
          ) : (
            <div className="space-y-2.5">
              {data!.lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-[#24181E]">{p.name}</p>
                    <p className="text-[10px] text-[#75616B]">{p.sku} • Min required: {p.min_stock_qty}</p>
                  </div>
                  <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                    {p.stock_qty} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-[#E4E7EB] bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#24181E]">Recent Orders</h2>
          <Link href="/admin/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-[#D94B7F] hover:underline">
            View All <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {(data?.recentOrders.length || 0) === 0 ? (
          <p className="py-10 text-center text-xs text-[#9A8790]">No orders placed yet. Orders from the storefront and Retail POS will appear here live.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E7EB] text-[10px] uppercase tracking-wider text-[#75616B]">
                  <th className="py-2.5 pr-4">Order #</th>
                  <th className="py-2.5 pr-4">Channel</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Payment</th>
                  <th className="py-2.5 pr-4 text-right">Amount</th>
                  <th className="py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5]">
                {data!.recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FFF8FA]">
                    <td className="py-3 pr-4 font-bold text-[#24181E]">{o.order_number}</td>
                    <td className="py-3 pr-4 uppercase text-[10px] font-semibold text-[#9E2A55]">{o.channel}</td>
                    <td className="py-3 pr-4">{o.customer_name}</td>
                    <td className="py-3 pr-4"><StatusBadge status={o.order_status} /></td>
                    <td className="py-3 pr-4"><StatusBadge status={o.payment_status} /></td>
                    <td className="py-3 pr-4 text-right font-bold tabular-nums">{formatINR(o.total_paise)}</td>
                    <td className="py-3 text-[#75616B]">{formatDateTime(o.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
