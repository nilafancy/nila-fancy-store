"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function CustomerAuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = mode === "login" ? "/api/auth/customer/login" : "/api/auth/customer/register";
      const payload = mode === "login" ? { email, password } : { name, phone, email, password };
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication failed");
      toast.success(mode === "login" ? "Welcome back!" : "Account created!");
      router.push("/account");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-[#F0B4CA]/60 bg-white p-8 shadow-sm">
      <h1 className="font-display text-center text-3xl font-semibold text-[#24181E]">
        {mode === "login" ? "Welcome Back" : "Create Your Account"}
      </h1>
      <p className="mt-1.5 text-center text-xs text-[#75616B]">
        {mode === "login"
          ? "Sign in to view your orders, wishlist & saved address."
          : "Join NILA FANCY STORE for faster checkout and order tracking."}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {mode === "register" && (
          <>
            <div>
              <Label htmlFor="cust-name">Full Name</Label>
              <Input id="cust-name" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="cust-phone">Phone Number</Label>
              <Input id="cust-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </>
        )}
        <div>
          <Label htmlFor="cust-email">Email Address</Label>
          <Input id="cust-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="cust-pass">Password</Label>
          <Input id="cust-pass" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" disabled={loading} size="lg" className="w-full">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "login" ? "Sign In" : "Create Account"}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-[#75616B]">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href="/register" className="font-semibold text-[#D94B7F] hover:underline">
              Register an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-[#D94B7F] hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
