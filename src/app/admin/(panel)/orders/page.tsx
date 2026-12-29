import { db } from "@/lib/db";
import { OrdersAdminClient } from "@/components/admin/orders-client";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const settings = await db.getStoreSettings();
  return <OrdersAdminClient settings={settings} />;
}
