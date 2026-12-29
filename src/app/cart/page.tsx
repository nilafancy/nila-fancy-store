import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { CartClient } from "@/components/storefront/cart-client";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const settings = await db.getStoreSettings();
  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="font-display mb-8 text-4xl font-semibold text-[#24181E]">Shopping Bag</h1>
        <CartClient
          deliveryChargePaise={settings.delivery_charge_paise}
          freeThresholdPaise={settings.free_delivery_threshold_paise}
        />
      </div>
    </StorefrontShell>
  );
}
