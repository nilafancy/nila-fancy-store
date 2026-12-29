import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/security";
import { db } from "@/lib/db";
import { PosClient } from "@/components/admin/pos-client";

export const dynamic = "force-dynamic";

export default async function AdminPosPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  const settings = await db.getStoreSettings();
  return <PosClient settings={settings} canOverridePrice={session.adminRole === "super_admin"} />;
}
