import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { CheckoutClient } from "@/components/storefront/checkout-client";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const settings = await db.getStoreSettings();
  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="font-display mb-8 text-4xl font-semibold text-[#24181E]">Checkout</h1>
        <CheckoutClient settings={settings} />
      </div>
    </StorefrontShell>
  );
}
