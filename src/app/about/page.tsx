import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const content = await db.getWebsiteContent();
  return (
    <StorefrontShell>
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D94B7F]">Our Story</p>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#24181E] sm:text-5xl">
            {content.about.title}
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-base leading-relaxed text-[#4A3740]">
            {content.about.story}
          </p>
        </div>

        <div className="mx-auto mt-12 max-w-3xl overflow-hidden rounded-3xl border border-[#F0B4CA]/70 bg-[#F9D7E2] shadow-sm">
          <img
            src="/images/nila-brand-banner.jpg"
            alt="NILA FANCY STORE — Shop • Shine • Smile"
            className="aspect-[3/2] h-auto w-full object-cover"
          />
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {content.about.highlights.map((h) => (
            <div key={h.title} className="rounded-2xl border border-[#E4E7EB] bg-[#FFF8FA] p-6">
              <h2 className="font-display text-2xl font-semibold text-[#9E2A55]">{h.title}</h2>
              <p className="mt-2 text-sm text-[#4A3740]">{h.description}</p>
            </div>
          ))}
        </div>
      </div>
    </StorefrontShell>
  );
}
