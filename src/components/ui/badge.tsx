import * as React from "react";
import { cn } from "@/lib/utils";

const TONE_MAP: Record<string, string> = {
  blush: "bg-[#FCEEF3] text-[#9E2A55] border-[#F0B4CA]/70",
  silver: "bg-[#F1F3F5] text-[#4A3740] border-[#CFD5DC]",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
  info: "bg-sky-50 text-sky-700 border-sky-200",
};

export function Badge({
  tone = "blush",
  className,
  children,
}: {
  tone?: keyof typeof TONE_MAP;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap",
        TONE_MAP[tone] || TONE_MAP.blush,
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = (status || "").toLowerCase();
  if (["paid", "approved", "delivered", "processed", "active"].includes(s)) {
    return <Badge tone="success">{s.replace(/_/g, " ")}</Badge>;
  }
  if (["verification_pending", "pending", "partial"].includes(s)) {
    return <Badge tone="warning">{s.replace(/_/g, " ")}</Badge>;
  }
  if (["cancelled", "rejected", "failed", "refunded", "returned"].includes(s)) {
    return <Badge tone="danger">{s.replace(/_/g, " ")}</Badge>;
  }
  if (["confirmed", "processing", "shipped"].includes(s)) {
    return <Badge tone="info">{s.replace(/_/g, " ")}</Badge>;
  }
  return <Badge tone="silver">{s.replace(/_/g, " ")}</Badge>;
}
