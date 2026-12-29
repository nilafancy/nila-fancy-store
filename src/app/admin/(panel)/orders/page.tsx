import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/security";
import { db } from "@/lib/db";
import { OrdersAdminClient } from "@/components/admin/orders-client";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (session.adminRole !== "super_admin") redirect("/admin/pos");
  const settings = await db.getStoreSettings();
  return <OrdersAdminClient settings={settings} />;
}
