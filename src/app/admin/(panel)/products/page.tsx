import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/security";
import { ProductsAdminClient } from "@/components/admin/products-client";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (session.adminRole !== "super_admin") redirect("/admin/pos");
  return <ProductsAdminClient />;
}
