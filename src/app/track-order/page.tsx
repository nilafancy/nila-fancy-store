import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { TrackOrderClient } from "@/components/storefront/track-order-client";

export const dynamic = "force-dynamic";

export default async function TrackOrderPage() {
  const settings = await db.getStoreSettings();
  return (
    <StorefrontShell>
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94B7F]">Order Status</p>
          <h1 className="font-display mt-1 text-4xl font-semibold text-[#24181E]">Track Your Order</h1>
        </div>
        <TrackOrderClient settings={settings} />
      </div>
    </StorefrontShell>
  );
}
