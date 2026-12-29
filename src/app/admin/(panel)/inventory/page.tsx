import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/security";
import { InventoryClient } from "@/components/admin/inventory-client";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return <InventoryClient canEdit={session.adminRole === "super_admin"} />;
}
