import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NILA FANCY STORE",
    short_name: "NILA FANCY",
    description:
      "Shop • Shine • Smile — Hair accessories, cosmetics, silver jewellery, bags, kids fancy items & gifts.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFF8FA",
    theme_color: "#D94B7F",
    icons: [
      {
        src: "/images/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/images/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/images/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Retail POS",
        short_name: "POS",
        url: "/admin/pos",
        icons: [{ src: "/images/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Admin Panel",
        short_name: "Admin",
        url: "/admin",
        icons: [{ src: "/images/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Shop Catalog",
        short_name: "Shop",
        url: "/shop",
        icons: [{ src: "/images/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
