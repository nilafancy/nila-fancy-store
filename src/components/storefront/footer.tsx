import Link from "next/link";
import { Mail, MapPin, Phone, Clock } from "lucide-react";
import type { Category, StoreSettings, WebsiteContentMap } from "@/lib/types";

export function StoreFooter({
  settings,
  content,
  categories,
}: {
  settings: StoreSettings;
  content: WebsiteContentMap;
  categories: Category[];
}) {
  return (
    <footer className="border-t border-[#E4E7EB] bg-[#FFF8FA] text-[#4A3740]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={settings.logo_url || "/images/nila-logo.png"}
                alt={settings.store_name}
                className="h-16 w-16 rounded-full object-contain shadow-sm ring-1 ring-[#F0B4CA]/70"
              />
              <div>
                <p className="font-display text-xl font-bold leading-tight text-[#9E2A55]">
                  {settings.store_name}
                </p>
                <p className="text-[11px] font-medium tracking-wider text-[#75616B]">
                  {settings.tagline || "Shop • Shine • Smile"}
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#75616B]">
              {content.footer?.description ||
                "Your destination for curated hair accessories, cosmetics, silver jewellery, evening bags, kids fancy sets, and keepsake gifts."}
            </p>
            <div className="flex items-center gap-3 pt-1">
              {settings.social_instagram && (
                <a
                  href={settings.social_instagram}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#CFD5DC] bg-white text-[#75616B] transition hover:border-[#D94B7F] hover:text-[#D94B7F]"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>
                </a>
              )}
              {settings.social_facebook && (
                <a
                  href={settings.social_facebook}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#CFD5DC] bg-white text-[#75616B] transition hover:border-[#D94B7F] hover:text-[#D94B7F]"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
                </a>
              )}
              {settings.social_youtube && (
                <a
                  href={settings.social_youtube}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="YouTube"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#CFD5DC] bg-white text-[#75616B] transition hover:border-[#D94B7F] hover:text-[#D94B7F]"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22.5 6.4a2.8 2.8 0 0 0-2-2C18.8 4 12 4 12 4s-6.8 0-8.5.4a2.8 2.8 0 0 0-2 2A29 29 0 0 0 1 12a29 29 0 0 0 .5 5.6 2.8 2.8 0 0 0 2 2C5.2 20 12 20 12 20s6.8 0 8.5-.4a2.8 2.8 0 0 0 2-2A29 29 0 0 0 23 12a29 29 0 0 0-.5-5.6z"/><polygon points="9.8 15.5 15.5 12 9.8 8.5 9.8 15.5" fill="currentColor" stroke="none"/></svg>
                </a>
              )}
            </div>
          </div>

          {/* Categories */}
          <div>
            <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[#24181E]">
              Collections
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/shop" className="text-[#75616B] hover:text-[#D94B7F]">
                  All Products
                </Link>
              </li>
              {categories.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/categories/${c.slug}`}
                    className="text-[#75616B] hover:text-[#D94B7F]"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[#24181E]">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/track-order" className="text-[#75616B] hover:text-[#D94B7F]">Track Your Order</Link></li>
              <li><Link href="/orders" className="text-[#75616B] hover:text-[#D94B7F]">My Orders</Link></li>
              <li><Link href="/account" className="text-[#75616B] hover:text-[#D94B7F]">My Account</Link></li>
              <li><Link href="/about" className="text-[#75616B] hover:text-[#D94B7F]">About Us</Link></li>
              <li><Link href="/contact" className="text-[#75616B] hover:text-[#D94B7F]">Contact Store</Link></li>
              <li><Link href="/admin" className="text-[#9E2A55] font-medium hover:underline">Admin &amp; POS Portal</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[#24181E]">
              Visit Our Boutique
            </h3>
            <ul className="space-y-3 text-sm text-[#75616B]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D94B7F]" />
                <span>{settings.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#D94B7F]" />
                <a href={`tel:${settings.phone}`} className="hover:text-[#D94B7F]">
                  {settings.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#D94B7F]" />
                <a href={`mailto:${settings.email}`} className="hover:text-[#D94B7F]">
                  {settings.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-[#D94B7F]" />
                <span>{settings.opening_hours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[#F0B4CA]/40 pt-6 text-xs text-[#75616B] sm:flex-row">
          <p>{content.footer?.copyright || `© 2026 ${settings.store_name}. All rights reserved.`}</p>
          <p className="tracking-wide">
            Payments accepted: UPI QR • Cash on Delivery • Pay at Store
          </p>
        </div>
      </div>
    </footer>
  );
}
