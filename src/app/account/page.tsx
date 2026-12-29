import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { AccountClient } from "@/components/storefront/account-client";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const products = await db.listProducts({ onlyActive: true });
  return (
    <StorefrontShell>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <AccountClient allProducts={products} />
      </div>
    </StorefrontShell>
  );
}
