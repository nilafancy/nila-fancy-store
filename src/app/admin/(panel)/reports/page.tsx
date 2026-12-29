import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/security";
import { ReportsAdminClient } from "@/components/admin/reports-client";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (session.adminRole !== "super_admin") redirect("/admin/pos");
  return <ReportsAdminClient />;
}
