import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Cormorant_Garamond } from "next/font/google";
import { Toaster } from "sonner";
import { db } from "@/lib/db";
import { CartProvider } from "@/components/providers/cart-provider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#D94B7F",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await db.getStoreSettings().catch(() => null);
  return {
    title: settings?.seo_title || "NILA FANCY STORE | Hair Accessories, Jewellery, Cosmetics & Gifts",
    description:
      settings?.seo_description ||
      "Premium pink & silver boutique offering hair accessories, cosmetics, silver jewellery, bags, kids fancy items, and curated gifts.",
    appleWebApp: {
      capable: true,
      title: "NILA FANCY STORE",
      statusBarStyle: "default",
    },
    icons: {
      apple: "/images/icon-192.png",
    },
  };
}

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await db.getStoreSettings().catch(() => null);
  return (
    <html lang="en" className={`${plusJakarta.variable} ${cormorant.variable}`}>
      <body
        className="min-h-screen bg-white text-[#24181E] antialiased"
        style={
          settings
            ? ({
                "--brand-primary": settings.theme_primary || "#D94B7F",
                "--brand-secondary": settings.theme_secondary || "#FCEEF3",
                "--brand-accent": settings.theme_accent || "#CFD5DC",
              } as React.CSSProperties)
            : undefined
        }
      >
        <CartProvider>
          {children}
          <Toaster
            position="top-right"
            richColors
            toastOptions={{
              style: {
                borderRadius: "14px",
                border: "1px solid #F0B4CA",
              },
            }}
          />
        </CartProvider>
      </body>
    </html>
  );
}
