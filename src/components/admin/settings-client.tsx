"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, Loader2, Save, Shield, Upload, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { paiseToRupees, rupeesToPaise } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";
import type { AuditLog, StoreSettings } from "@/lib/types";

export function SettingsAdminClient() {
  const [tab, setTab] = useState<"store" | "payments" | "security" | "audit">("store");
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [credForm, setCredForm] = useState({ currentPassword: "", newUsername: "", newPassword: "", fullName: "" });
  const [staffForm, setStaffForm] = useState({ username: "", password: "", full_name: "", role: "cashier" });

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((d) => setSettings(d.settings));
    fetch("/api/admin/audit-logs")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.logs) setLogs(d.logs);
      });
  }, []);

  const saveSettings = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setSettings(data.settings);
      toast.success("Store settings saved!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleAssetUpload = async (field: "logo" | "qr", e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", field === "logo" ? "branding" : "qr");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      if (field === "logo") {
        setSettings({ ...settings, logo_url: data.url, logo_public_id: data.public_id });
      } else {
        setSettings({ ...settings, payment_qr_url: data.url, payment_qr_public_id: data.public_id });
      }
      toast.success("Uploaded! Click Save Settings to apply.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/admin/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentPassword: credForm.currentPassword,
        newUsername: credForm.newUsername || undefined,
        newPassword: credForm.newPassword || undefined,
        fullName: credForm.fullName || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Could not update credentials");
      return;
    }
    toast.success("Admin credentials updated securely!");
    setCredForm({ currentPassword: "", newUsername: "", newPassword: "", fullName: "" });
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(staffForm),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Could not create staff user");
      return;
    }
    toast.success(`Staff account "${data.user.username}" created!`);
    setStaffForm({ username: "", password: "", full_name: "", role: "cashier" });
  };

  if (!settings) return <div className="py-12 text-center text-sm text-[#75616B]">Loading settings...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#24181E]">Settings &amp; Security</h1>
          <p className="text-xs text-[#75616B]">Configure store identity, UPI QR payments, theme colors, admin credentials, RBAC, and audit logs.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: "store", label: "Store & SEO" },
            { id: "payments", label: "Payments & QR" },
            { id: "security", label: "Security & RBAC" },
            { id: "audit", label: "Audit Logs" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === t.id ? "bg-[#D94B7F] text-white" : "border border-[#CFD5DC] bg-white text-[#4A3740]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "store" && (
        <div className="space-y-5 rounded-2xl border border-[#E4E7EB] bg-white p-6">
          <div className="flex flex-wrap items-center gap-4 border-b border-[#E4E7EB] pb-4">
            <img
              src={settings.logo_url || "/images/nila-logo.png"}
              alt="Store logo"
              className="h-16 w-16 rounded-full border border-[#F0B4CA]/60 object-contain p-0.5 shadow-sm"
            />
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[#CFD5DC] px-4 text-xs font-semibold hover:border-[#D94B7F]">
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              Upload Custom Logo
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleAssetUpload("logo", e)} />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>Store Name</Label><Input value={settings.store_name} onChange={(e) => setSettings({ ...settings, store_name: e.target.value })} /></div>
            <div><Label>Tagline</Label><Input value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} /></div>
            <div><Label>Phone</Label><Input value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} /></div>
            <div><Label>WhatsApp Number</Label><Input value={settings.whatsapp_number} onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })} /></div>
            <div><Label>Email</Label><Input value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} /></div>
            <div><Label>GSTIN</Label><Input value={settings.gst_number} onChange={(e) => setSettings({ ...settings, gst_number: e.target.value })} /></div>
            <div className="sm:col-span-2"><Label>Address</Label><Input value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} /></div>
            <div><Label>Opening Hours</Label><Input value={settings.opening_hours} onChange={(e) => setSettings({ ...settings, opening_hours: e.target.value })} /></div>
            <div><Label>Default GST %</Label><Input type="number" step="0.5" value={settings.default_gst_percent} onChange={(e) => setSettings({ ...settings, default_gst_percent: Number(e.target.value) })} /></div>
            <div><Label>Delivery Charge (₹)</Label><Input type="number" value={paiseToRupees(settings.delivery_charge_paise)} onChange={(e) => setSettings({ ...settings, delivery_charge_paise: rupeesToPaise(e.target.value) })} /></div>
            <div><Label>Free Delivery Above (₹)</Label><Input type="number" value={paiseToRupees(settings.free_delivery_threshold_paise)} onChange={(e) => setSettings({ ...settings, free_delivery_threshold_paise: rupeesToPaise(e.target.value) })} /></div>
            <div><Label>Minimum Order Value (₹)</Label><Input type="number" value={paiseToRupees(settings.min_order_paise)} onChange={(e) => setSettings({ ...settings, min_order_paise: rupeesToPaise(e.target.value) })} /></div>
            <div className="grid grid-cols-3 gap-2">
              <div><Label>Primary</Label><Input type="color" value={settings.theme_primary} onChange={(e) => setSettings({ ...settings, theme_primary: e.target.value })} /></div>
              <div><Label>Blush</Label><Input type="color" value={settings.theme_secondary} onChange={(e) => setSettings({ ...settings, theme_secondary: e.target.value })} /></div>
              <div><Label>Silver</Label><Input type="color" value={settings.theme_accent} onChange={(e) => setSettings({ ...settings, theme_accent: e.target.value })} /></div>
            </div>
            <div><Label>Instagram URL</Label><Input value={settings.social_instagram} onChange={(e) => setSettings({ ...settings, social_instagram: e.target.value })} /></div>
            <div><Label>Facebook URL</Label><Input value={settings.social_facebook} onChange={(e) => setSettings({ ...settings, social_facebook: e.target.value })} /></div>
            <div className="sm:col-span-2"><Label>SEO Title</Label><Input value={settings.seo_title} onChange={(e) => setSettings({ ...settings, seo_title: e.target.value })} /></div>
            <div className="sm:col-span-2"><Label>SEO Description</Label><Input value={settings.seo_description} onChange={(e) => setSettings({ ...settings, seo_description: e.target.value })} /></div>
          </div>

          <Button onClick={saveSettings} disabled={saving}><Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Store Settings"}</Button>
        </div>
      )}

      {tab === "payments" && (
        <div className="space-y-5 rounded-2xl border border-[#E4E7EB] bg-white p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>UPI ID</Label><Input value={settings.upi_id} onChange={(e) => setSettings({ ...settings, upi_id: e.target.value })} placeholder="nilafancystore@upi" /></div>
            <div><Label>Account Holder Name</Label><Input value={settings.upi_account_name} onChange={(e) => setSettings({ ...settings, upi_account_name: e.target.value })} /></div>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#F0B4CA] bg-[#FFF8FA] p-4">
            {settings.payment_qr_url ? (
              <img src={settings.payment_qr_url} alt="Payment QR" className="h-28 w-28 rounded-xl border border-[#CFD5DC] bg-white object-contain" />
            ) : (
              <div className="flex h-28 w-28 items-center justify-center rounded-xl border border-dashed border-[#CFD5DC] bg-white text-center text-[10px] text-[#75616B] p-2">
                Auto-generated QR from UPI ID
              </div>
            )}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#24181E]">Payment QR Code Image</p>
              <p className="text-[11px] text-[#75616B]">Upload your custom PhonePe/GPay QR image, or leave empty to generate a live dynamic UPI QR with the exact order amount.</p>
              <div className="flex gap-2">
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#D94B7F] px-3.5 text-xs font-semibold text-white">
                  <Upload className="h-3.5 w-3.5" /> Upload QR Image
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleAssetUpload("qr", e)} />
                </label>
                {settings.payment_qr_url && (
                  <Button size="sm" variant="outline" onClick={() => setSettings({ ...settings, payment_qr_url: "", payment_qr_public_id: null })}>
                    Use Dynamic QR
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Enabled Storefront Payment Methods</Label>
            <div className="flex flex-wrap gap-6 text-xs font-semibold">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={settings.enable_upi_qr} onChange={(e) => setSettings({ ...settings, enable_upi_qr: e.target.checked })} />
                UPI QR Payment (Manual Verification)
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={settings.enable_cod} onChange={(e) => setSettings({ ...settings, enable_cod: e.target.checked })} />
                Cash on Delivery (COD)
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={settings.enable_pay_at_store} onChange={(e) => setSettings({ ...settings, enable_pay_at_store: e.target.checked })} />
                Pay at Store Pickup
              </label>
            </div>
          </div>

          <Button onClick={saveSettings} disabled={saving}><Save className="h-4 w-4" /> Save Payment Settings</Button>
        </div>
      )}

      {tab === "security" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleUpdateCredentials} className="space-y-4 rounded-2xl border border-[#E4E7EB] bg-white p-6">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#24181E]">
              <KeyRound className="h-4 w-4 text-[#D94B7F]" /> Change Admin Username / Password
            </h2>
            <div><Label>Current Password *</Label><Input required type="password" value={credForm.currentPassword} onChange={(e) => setCredForm({ ...credForm, currentPassword: e.target.value })} /></div>
            <div><Label>New Username (optional)</Label><Input value={credForm.newUsername} onChange={(e) => setCredForm({ ...credForm, newUsername: e.target.value })} /></div>
            <div><Label>New Password (optional)</Label><Input type="password" value={credForm.newPassword} onChange={(e) => setCredForm({ ...credForm, newPassword: e.target.value })} /></div>
            <div><Label>Display Name (optional)</Label><Input value={credForm.fullName} onChange={(e) => setCredForm({ ...credForm, fullName: e.target.value })} /></div>
            <Button type="submit">Update Credentials</Button>
          </form>

          <form onSubmit={handleCreateStaff} className="space-y-4 rounded-2xl border border-[#E4E7EB] bg-white p-6">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#24181E]">
              <Shield className="h-4 w-4 text-[#D94B7F]" /> Add Staff / Cashier Account (RBAC)
            </h2>
            <div><Label>Full Name *</Label><Input required value={staffForm.full_name} onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })} /></div>
            <div><Label>Username *</Label><Input required value={staffForm.username} onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })} /></div>
            <div><Label>Password *</Label><Input required type="password" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} /></div>
            <div>
              <Label>Role</Label>
              <Select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}>
                <option value="cashier">Cashier (POS &amp; Stock View Only)</option>
                <option value="staff">Staff (POS &amp; Stock View Only)</option>
                <option value="manager">Manager (POS &amp; Stock View Only)</option>
                <option value="super_admin">Admin (Full Control &amp; Price Editing)</option>
              </Select>
            </div>
            <Button type="submit" variant="blush">Create Staff Account</Button>
          </form>
        </div>
      )}

      {tab === "audit" && (
        <div className="overflow-hidden rounded-2xl border border-[#E4E7EB] bg-white">
          <div className="flex items-center gap-2 border-b border-[#E4E7EB] bg-[#FFF8FA] px-5 py-3 text-xs font-bold text-[#24181E]">
            <FileText className="h-4 w-4 text-[#D94B7F]" /> Security &amp; Activity Audit Trail ({logs.length})
          </div>
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4E7EB] text-[10px] uppercase text-[#75616B]">
                <tr>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Entity</th>
                  <th className="px-4 py-2.5">IP</th>
                  <th className="px-4 py-2.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5]">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 font-mono text-[11px] font-bold text-[#9E2A55]">{l.action}</td>
                    <td className="px-4 py-2.5">{l.actor_name || l.actor_type}</td>
                    <td className="px-4 py-2.5 text-[#4A3740]">{l.entity_type}</td>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-[#75616B]">{l.ip_address || "-"}</td>
                    <td className="px-4 py-2.5 text-[#75616B]">{formatDateTime(l.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
