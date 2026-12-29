"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid credentials");
      toast.success(`Welcome back, ${data.admin.full_name}!`);
      router.push(data.admin.role === "super_admin" ? "/admin" : "/admin/pos");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#FFF8FA] via-[#FCEEF3] to-[#F1F3F5] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#F0B4CA]/60 bg-white p-8 shadow-[0_24px_60px_-24px_rgba(158,42,85,0.22)]">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/images/nila-logo.png"
            alt="NILA FANCY STORE"
            className="h-28 w-28 rounded-full object-contain shadow-md ring-2 ring-[#F0B4CA]/70"
          />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#F0B4CA] bg-[#FCEEF3] px-3 py-1 text-[11px] font-semibold text-[#9E2A55]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Protected Admin &amp; POS Portal
          </div>
          <p className="mt-2 text-xs text-[#75616B]">
            Sign in with your administrator credentials. Sessions expire securely after 12 hours.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="admin-user">Username</Label>
            <Input
              id="admin-user"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
            />
          </div>
          <div>
            <Label htmlFor="admin-pass">Password</Label>
            <Input
              id="admin-pass"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </div>
          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={loading} className="w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            Sign In to Admin Panel
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs font-medium text-[#75616B] hover:text-[#D94B7F]">
            ← Back to NILA FANCY STORE Online Store
          </Link>
        </div>
      </div>
    </div>
  );
}
