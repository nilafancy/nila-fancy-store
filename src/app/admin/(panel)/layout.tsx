import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/security";
import { db } from "@/lib/db";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  const settings = await db.getStoreSettings();
  return (
    <AdminShell session={session} storeName={settings.store_name}>
      {children}
    </AdminShell>
  );
}
