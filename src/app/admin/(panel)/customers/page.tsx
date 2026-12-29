import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/security";
import { CustomersAdminClient } from "@/components/admin/customers-client";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (session.adminRole !== "super_admin") redirect("/admin/pos");
  return <CustomersAdminClient />;
}
