import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const settings = await db.getStoreSettings();
  const waHref = `https://wa.me/${(settings.whatsapp_number || "").replace(/\D/g, "")}?text=${encodeURIComponent(
    `Hello ${settings.store_name}, I would like to enquire about your products.`
  )}`;

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D94B7F]">Get in Touch</p>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#24181E] sm:text-5xl">
            Contact {settings.store_name}
          </h1>
          <p className="mt-3 text-sm text-[#75616B]">Visit our retail boutique or reach us instantly on WhatsApp.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-5 rounded-3xl border border-[#F0B4CA]/60 bg-[#FFF8FA] p-8">
            <div className="flex items-start gap-4">
              <MapPin className="mt-1 h-5 w-5 text-[#D94B7F]" />
              <div>
                <h2 className="text-sm font-bold text-[#24181E]">Store Address</h2>
                <p className="mt-1 text-sm text-[#4A3740]">{settings.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Phone className="mt-1 h-5 w-5 text-[#D94B7F]" />
              <div>
                <h2 className="text-sm font-bold text-[#24181E]">Phone</h2>
                <a href={`tel:${settings.phone}`} className="mt-1 block text-sm text-[#4A3740] hover:text-[#D94B7F]">
                  {settings.phone}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Mail className="mt-1 h-5 w-5 text-[#D94B7F]" />
              <div>
                <h2 className="text-sm font-bold text-[#24181E]">Email</h2>
                <a href={`mailto:${settings.email}`} className="mt-1 block text-sm text-[#4A3740] hover:text-[#D94B7F]">
                  {settings.email}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Clock className="mt-1 h-5 w-5 text-[#D94B7F]" />
              <div>
                <h2 className="text-sm font-bold text-[#24181E]">Opening Hours</h2>
                <p className="mt-1 text-sm text-[#4A3740]">{settings.opening_hours}</p>
              </div>
            </div>

            {settings.whatsapp_number && (
              <a href={waHref} target="_blank" rel="noreferrer" className="block pt-2">
                <Button size="lg" className="w-full bg-emerald-600 hover:bg-emerald-700">
                  <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
                </Button>
              </a>
            )}
          </div>

          <div className="overflow-hidden rounded-3xl border border-[#F0B4CA]/60 bg-white">
            <img
              src="/images/nila-brand-banner.jpg"
              alt={settings.store_name}
              className="aspect-[3/2] h-auto w-full object-cover bg-[#F9D7E2]"
            />
            <div className="p-6">
              <h2 className="font-display text-2xl font-semibold text-[#24181E]">Bulk &amp; Bridal Gift Orders</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#75616B]">
                Planning a wedding return gift hamper, birthday party favour boxes, or festive corporate gifts? Reach out via WhatsApp or visit our counter for curated pricing and silver-ribbon packaging.
              </p>
            </div>
          </div>
        </div>
      </div>
    </StorefrontShell>
  );
}
