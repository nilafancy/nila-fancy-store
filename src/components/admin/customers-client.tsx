"use client";

import React, { useCallback, useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { formatINR } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import type { Customer } from "@/lib/types";

interface CustomerRow extends Customer {
  order_count?: number;
  total_spent_paise?: number;
}

export function CustomersAdminClient() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [form, setForm] = useState({ name: "", phone: "", email: "", city: "" });

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/customers");
    if (res.ok) setCustomers((await res.json()).customers || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Failed");
      return;
    }
    toast.success("Customer added!");
    setForm({ name: "", phone: "", email: "", city: "" });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#24181E]">Customers</h1>
        <p className="text-xs text-[#75616B]">Registered online shoppers and saved POS customers.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleAdd} className="h-fit space-y-3 rounded-2xl border border-[#E4E7EB] bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#24181E]">
            <UserPlus className="h-4 w-4 text-[#D94B7F]" /> Add Customer
          </h2>
          <div><Label>Name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <Button type="submit" className="w-full">Save Customer</Button>
        </form>

        <div className="overflow-hidden rounded-2xl border border-[#E4E7EB] bg-white lg:col-span-2">
          {customers.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#9A8790]">No customers registered yet.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFF8FA] text-[10px] uppercase tracking-wider text-[#75616B]">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3 text-center">Orders</th>
                  <th className="px-4 py-3 text-right">Total Spent</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5]">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#24181E]">{c.name}</p>
                      <p className="text-[10px] text-[#75616B]">{c.email || "-"}</p>
                    </td>
                    <td className="px-4 py-3">{c.phone || "-"}</td>
                    <td className="px-4 py-3">{c.city || "-"}</td>
                    <td className="px-4 py-3 text-center font-semibold">{c.order_count || 0}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-[#9E2A55]">{formatINR(c.total_spent_paise || 0)}</td>
                    <td className="px-4 py-3 text-[#75616B]">{formatDate(c.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
