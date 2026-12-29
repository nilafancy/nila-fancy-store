import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/security";
import { DashboardClient } from "@/components/admin/dashboard-client";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (session.adminRole !== "super_admin") redirect("/admin/pos");
  return <DashboardClient />;
}
