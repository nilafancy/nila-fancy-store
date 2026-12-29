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
  const account = await db.findAdminById(session.sub);
  if (!account || !account.is_active) {
    redirect("/admin/login");
  }
  const syncedSession = {
    ...session,
    adminRole: account.role,
    username: account.username,
    name: account.full_name,
  };
  const settings = await db.getStoreSettings();
  return (
    <AdminShell session={syncedSession} storeName={settings.store_name}>
      {children}
    </AdminShell>
  );
}
