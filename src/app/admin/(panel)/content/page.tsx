import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/security";
import { CmsAdminClient } from "@/components/admin/cms-client";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (session.adminRole !== "super_admin") redirect("/admin/pos");
  return <CmsAdminClient />;
}
