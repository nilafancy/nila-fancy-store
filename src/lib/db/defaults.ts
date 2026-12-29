import type {
  Category,
  Product,
  StoreSettings,
  Supplier,
  WebsiteContentMap,
} from "../types";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: 1,
  store_name: "NILA FANCY STORE",
  tagline: "Shop • Shine • Smile",
  logo_url: "/images/nila-logo.png",
  logo_public_id: null,
  phone: "+91 98765 43210",
  whatsapp_number: "919876543210",
  email: "hello@nilafancystore.in",
  address: "42 Blossom Arcade, Main Market Road, T. Nagar, Chennai, Tamil Nadu 600017",
  gst_number: "33AABCN1234F1Z5",
  opening_hours: "Mon – Sun: 10:00 AM – 9:00 PM",
  delivery_charge_paise: 6000,
  free_delivery_threshold_paise: 99900,
  min_order_paise: 19900,
  default_gst_percent: 12,
  upi_id: "nilafancystore@upi",
  upi_account_name: "NILA FANCY STORE",
  payment_qr_url: "",
  payment_qr_public_id: null,
  enable_upi_qr: true,
  enable_cod: true,
  enable_pay_at_store: true,
  theme_primary: "#D94B7F",
  theme_secondary: "#FCEEF3",
  theme_accent: "#CFD5DC",
  social_instagram: "https://instagram.com/nilafancystore",
  social_facebook: "https://facebook.com/nilafancystore",
  social_youtube: "",
  seo_title: "NILA FANCY STORE | Hair Accessories, Jewellery, Cosmetics & Gift Items",
  seo_description:
    "Discover curated hair accessories, cosmetics, silver jewellery, pearl bags, kids fancy items, and luxury gift hampers at NILA FANCY STORE.",
  updated_at: new Date().toISOString(),
};

export const DEFAULT_WEBSITE_CONTENT: WebsiteContentMap = {
  hero: {
    eyebrow: "New Season Boutique Edit",
    title: "Soft Blush, Shimmering Silver & Everyday Glamour",
    subtitle:
      "Handpicked hair accessories, radiant cosmetics, sterling-finish jewellery, evening bags, and keepsake gifts curated for women and little princesses.",
    ctaLabel: "Shop Collection",
    ctaHref: "/shop",
    secondaryLabel: "Explore Categories",
    secondaryHref: "/categories",
    bannerUrl: "/images/nila-brand-banner.jpg",
  },
  promo: {
    eyebrow: "Curated Gift Hampers",
    title: "Wrap Every Celebration in Velvet & Silver",
    subtitle:
      "Complimentary satin ribbon wrapping on gift boxes above ₹999. Ideal for birthdays, weddings, and festive gifting.",
    ctaLabel: "Shop Gift Items",
    ctaHref: "/categories/gift-items",
    bannerUrl: "/images/promo-banner.jpg",
  },
  announcement: {
    enabled: true,
    text: "Free shipping on orders above ₹999 • Pay easily via UPI QR, Cash on Delivery, or Store Pickup",
  },
  about: {
    title: "About NILA FANCY STORE",
    story:
      "Born from a love of delicate craftsmanship and joyful everyday styling, NILA FANCY STORE brings together boutique-quality hair accessories, skin-loving cosmetics, silver-toned jewellery, statement bags, kids fancy sets, and thoughtful gift hampers — both online and at our retail counter.",
    highlights: [
      {
        title: "Curated Quality",
        description: "Every clip, clasp, and pearl is inspected by hand before packing.",
      },
      {
        title: "Boutique Pricing",
        description: "Luxury aesthetics priced honestly for everyday celebrations.",
      },
      {
        title: "In-Store & Online",
        description: "Instant POS billing in-store and smooth pan-India delivery online.",
      },
    ],
  },
  footer: {
    description:
      "Your premier destination for refined hair accessories, cosmetics, jewellery, evening bags, kids fancy treasures, and curated gift boxes.",
    copyright: "© 2026 NILA FANCY STORE. All rights reserved.",
  },
  navigation: {
    links: [
      { label: "Home", href: "/" },
      { label: "Shop", href: "/shop" },
      { label: "Categories", href: "/categories" },
      { label: "Track Order", href: "/track-order" },
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
};

export interface SeedCategorySpec {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
}

export const SEED_CATEGORIES: SeedCategorySpec[] = [
  {
    id: "11111111-1111-4111-8111-000000000001",
    name: "Hair Accessories",
    slug: "hair-accessories",
    description: "Pearl claw clips, crystal tiaras, silk scrunchies & bridal pins.",
    image_url: "/images/cat-hair-accessories.jpg",
    sort_order: 1,
  },
  {
    id: "11111111-1111-4111-8111-000000000002",
    name: "Cosmetics",
    slug: "cosmetics",
    description: "Velvet lip tints, rose blush compacts, serums & pastel brushes.",
    image_url: "/images/cat-cosmetics.jpg",
    sort_order: 2,
  },
  {
    id: "11111111-1111-4111-8111-000000000003",
    name: "Jewellery",
    slug: "jewellery",
    description: "Oxidized silver jhumkas, crystal pendants & pearl bangles.",
    image_url: "/images/cat-jewellery.jpg",
    sort_order: 3,
  },
  {
    id: "11111111-1111-4111-8111-000000000004",
    name: "Bags",
    slug: "bags",
    description: "Quilted mini crossbodies, pearl clutches & party slings.",
    image_url: "/images/cat-bags.jpg",
    sort_order: 4,
  },
  {
    id: "11111111-1111-4111-8111-000000000005",
    name: "Kids Fancy Items",
    slug: "kids-fancy-items",
    description: "Tulle bow headbands, butterfly clips & princess charm sets.",
    image_url: "/images/cat-kids-fancy.jpg",
    sort_order: 5,
  },
  {
    id: "11111111-1111-4111-8111-000000000006",
    name: "Gift Items",
    slug: "gift-items",
    description: "Velvet keepsake hampers, scented candles & jewellery boxes.",
    image_url: "/images/cat-gift-items.jpg",
    sort_order: 6,
  },
];

export const SEED_SUPPLIERS: Omit<Supplier, "created_at" | "updated_at">[] = [
  {
    id: "33333333-3333-4333-8333-000000000001",
    name: "Blossom Pearl Wholesalers",
    contact_person: "Meena Sundaram",
    phone: "+91 98401 11223",
    email: "orders@blossompearl.in",
    address: "Parry's Corner, Chennai",
    gst_number: "33AABCB1234F1Z5",
    notes: "Primary pearl clips & hair accessories supplier",
    is_active: true,
  },
  {
    id: "33333333-3333-4333-8333-000000000002",
    name: "LuxeBeauty Distributors",
    contact_person: "Karthik Rajan",
    phone: "+91 98402 33445",
    email: "sales@luxebeauty.in",
    address: "Commercial Street, Bengaluru",
    gst_number: "29AABCL5678G1Z2",
    notes: "Cosmetics & skincare distributor",
    is_active: true,
  },
  {
    id: "33333333-3333-4333-8333-000000000003",
    name: "SilverCraft Artisans",
    contact_person: "Priya Nair",
    phone: "+91 98403 55667",
    email: "priya@silvercraft.in",
    address: "Johari Bazaar, Jaipur",
    gst_number: "08AABCS9012H1Z8",
    notes: "Oxidized silver & rhodium jewellery",
    is_active: true,
  },
];

export interface SeedProductSpec {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  sku: string;
  barcode: string;
  short_description: string;
  description: string;
  price_paise: number;
  purchase_price_paise: number;
  discount_type: Product["discount_type"];
  discount_value: number;
  gst_percent: number;
  stock_qty: number;
  min_stock_qty: number;
  is_featured: boolean;
  tags: string[];
  images: string[];
  variants?: { name: string; sku: string; price_paise: number | null; stock_qty: number; attributes: Record<string, string> }[];
}

export const SEED_PRODUCTS: SeedProductSpec[] = [
  {
    id: "22222222-2222-4222-8222-000000000001",
    category_id: SEED_CATEGORIES[0].id,
    name: "Blush Satin Pearl Claw Set",
    slug: "blush-satin-pearl-claw-set",
    sku: "NFS-HA-001",
    barcode: "8901000100011",
    short_description: "Hand-beaded blush satin claw clips with crystal pins & silk scrunchies.",
    description:
      "Elevate daily hair styling with this curated 5-piece set featuring two pearl-trimmed blush satin claw clips, three crystal bobby pins, and two gentle mulberry silk scrunchies.",
    price_paise: 54900,
    purchase_price_paise: 26000,
    discount_type: "percent",
    discount_value: 10,
    gst_percent: 12,
    stock_qty: 42,
    min_stock_qty: 8,
    is_featured: true,
    tags: ["pearl", "bridal", "bestseller"],
    images: ["/images/cat-hair-accessories.jpg", "/images/hero-banner.jpg"],
    variants: [
      { name: "Blush Pink", sku: "NFS-HA-001-PK", price_paise: null, stock_qty: 24, attributes: { color: "Blush Pink" } },
      { name: "Ivory Pearl", sku: "NFS-HA-001-IV", price_paise: 57900, stock_qty: 18, attributes: { color: "Ivory Pearl" } },
    ],
  },
  {
    id: "22222222-2222-4222-8222-000000000002",
    category_id: SEED_CATEGORIES[0].id,
    name: "Celestial Crystal Bridal Tiara",
    slug: "celestial-crystal-bridal-tiara",
    sku: "NFS-HA-002",
    barcode: "8901000100028",
    short_description: "Rhodium-finished silver floral tiara studded with zirconia and pearls.",
    description:
      "Lightweight and flexible silver-toned tiara encrusted with marquise crystals and dainty seed pearls. Perfect for weddings, receptions, and milestone celebrations.",
    price_paise: 129900,
    purchase_price_paise: 62000,
    discount_type: "percent",
    discount_value: 15,
    gst_percent: 12,
    stock_qty: 14,
    min_stock_qty: 5,
    is_featured: true,
    tags: ["tiara", "bridal", "silver"],
    images: ["/images/prod-pearl-tiara.jpg", "/images/hero-banner.jpg"],
  },
  {
    id: "22222222-2222-4222-8222-000000000003",
    category_id: SEED_CATEGORIES[1].id,
    name: "Rose Velvet Lip Gloss Trio",
    slug: "rose-velvet-lip-gloss-trio",
    sku: "NFS-CO-001",
    barcode: "8901000200018",
    short_description: "Three hydrating rose-nude velvet gloss shades with brushed silver caps.",
    description:
      "Non-sticky botanical oil formula enriched with vitamin E. Includes Petal Pink, Warm Mauve, and Soft Rosewater shades suited for Indian skin tones.",
    price_paise: 89900,
    purchase_price_paise: 41000,
    discount_type: "percent",
    discount_value: 12,
    gst_percent: 18,
    stock_qty: 36,
    min_stock_qty: 10,
    is_featured: true,
    tags: ["lipgloss", "gift", "bestseller"],
    images: ["/images/prod-lip-tint-set.jpg", "/images/cat-cosmetics.jpg"],
  },
  {
    id: "22222222-2222-4222-8222-000000000004",
    category_id: SEED_CATEGORIES[1].id,
    name: "Dewy Rose Blush & Brush Edit",
    slug: "dewy-rose-blush-brush-edit",
    sku: "NFS-CO-002",
    barcode: "8901000200025",
    short_description: "Silky rose-gold shimmer compact paired with matte lipstick and serum.",
    description:
      "Create a luminous soft-focus complexion with our finely milled pressed shimmer blush, velvet matte lipstick, rosewater radiance serum, and ultra-soft pastel brush trio.",
    price_paise: 149900,
    purchase_price_paise: 74000,
    discount_type: "flat",
    discount_value: 15000,
    gst_percent: 18,
    stock_qty: 18,
    min_stock_qty: 6,
    is_featured: true,
    tags: ["blush", "makeup", "luxury"],
    images: ["/images/cat-cosmetics.jpg", "/images/prod-lip-tint-set.jpg"],
  },
  {
    id: "22222222-2222-4222-8222-000000000005",
    category_id: SEED_CATEGORIES[2].id,
    name: "Oxidized Silver Pearl Jhumkas",
    slug: "oxidized-silver-pearl-jhumkas",
    sku: "NFS-JW-001",
    barcode: "8901000300015",
    short_description: "Handcrafted antique silver jhumka earrings with clustered pearl drops.",
    description:
      "Feather-light floral carved bell jhumkas finished in premium oxidized silver plating with cascading pearl droplets. Hypoallergenic push-back closure.",
    price_paise: 64900,
    purchase_price_paise: 29000,
    discount_type: "percent",
    discount_value: 10,
    gst_percent: 3,
    stock_qty: 28,
    min_stock_qty: 6,
    is_featured: true,
    tags: ["jhumka", "silver", "ethnic"],
    images: ["/images/prod-silver-jhumka.jpg", "/images/cat-jewellery.jpg"],
  },
  {
    id: "22222222-2222-4222-8222-000000000006",
    category_id: SEED_CATEGORIES[2].id,
    name: "Silver Halo Pendant & Bangle Set",
    slug: "silver-halo-pendant-bangle-set",
    sku: "NFS-JW-002",
    barcode: "8901000300022",
    short_description: "Two-tone silver & rose-gold pendant, solitaire studs, and pearl bangles.",
    description:
      "Refined modern elegance for office-to-evening wear. Tarnish-resistant rhodium polish paired with luminous imitation pearls.",
    price_paise: 169900,
    purchase_price_paise: 82000,
    discount_type: "percent",
    discount_value: 15,
    gst_percent: 3,
    stock_qty: 16,
    min_stock_qty: 4,
    is_featured: true,
    tags: ["necklace", "bangles", "pearl"],
    images: ["/images/cat-jewellery.jpg", "/images/prod-silver-jhumka.jpg"],
  },
  {
    id: "22222222-2222-4222-8222-000000000007",
    category_id: SEED_CATEGORIES[3].id,
    name: "Ivory Pearl Evening Clutch",
    slug: "ivory-pearl-evening-clutch",
    sku: "NFS-BG-001",
    barcode: "8901000400012",
    short_description: "Hand-woven pearl beaded clutch with silver kiss-lock clasp and chain.",
    description:
      "Show-stopping ivory pearl-encrusted party clutch lined in blush satin. Comes with a detachable silver crossbody chain and fits modern smartphones.",
    price_paise: 189900,
    purchase_price_paise: 95000,
    discount_type: "percent",
    discount_value: 10,
    gst_percent: 18,
    stock_qty: 12,
    min_stock_qty: 4,
    is_featured: true,
    tags: ["clutch", "pearl", "party"],
    images: ["/images/prod-pearl-clutch.jpg", "/images/cat-bags.jpg"],
  },
  {
    id: "22222222-2222-4222-8222-000000000008",
    category_id: SEED_CATEGORIES[3].id,
    name: "Quilted Blush Mini Crossbody",
    slug: "quilted-blush-mini-crossbody",
    sku: "NFS-BG-002",
    barcode: "8901000400029",
    short_description: "Vegan leather quilted pink mini bag featuring brushed silver turn-lock.",
    description:
      "Chic compact silhouette crafted from buttery matte blush vegan leather with polished silver hardware and chain-woven shoulder strap.",
    price_paise: 159900,
    purchase_price_paise: 79000,
    discount_type: "flat",
    discount_value: 20000,
    gst_percent: 18,
    stock_qty: 9,
    min_stock_qty: 4,
    is_featured: true,
    tags: ["crossbody", "pink", "trending"],
    images: ["/images/cat-bags.jpg", "/images/prod-pearl-clutch.jpg"],
  },
  {
    id: "22222222-2222-4222-8222-000000000009",
    category_id: SEED_CATEGORIES[4].id,
    name: "Princess Tulle Bow & Tiara Box",
    slug: "princess-tulle-bow-tiara-box",
    sku: "NFS-KF-001",
    barcode: "8901000500019",
    short_description: "Soft tulle bow headbands, sparkling butterfly clips & charm bracelets.",
    description:
      "Gentle satin-wrapped headbands and pinch-free butterfly clips designed for tender comfort during birthday parties and festive dress-up.",
    price_paise: 74900,
    purchase_price_paise: 32000,
    discount_type: "percent",
    discount_value: 10,
    gst_percent: 12,
    stock_qty: 30,
    min_stock_qty: 6,
    is_featured: true,
    tags: ["kids", "butterfly", "party"],
    images: ["/images/cat-kids-fancy.jpg"],
  },
  {
    id: "22222222-2222-4222-8222-000000000010",
    category_id: SEED_CATEGORIES[4].id,
    name: "Sparkle Butterfly Clip Collection",
    slug: "sparkle-butterfly-clip-collection",
    sku: "NFS-KF-002",
    barcode: "8901000500026",
    short_description: "Set of 6 pastel crystal butterfly clips with beaded bracelets.",
    description:
      "Lightweight enamel and rhinestone butterfly hair clips paired with stretchable rose-quartz toned pearl bracelets.",
    price_paise: 42900,
    purchase_price_paise: 18000,
    discount_type: "none",
    discount_value: 0,
    gst_percent: 12,
    stock_qty: 4,
    min_stock_qty: 6,
    is_featured: false,
    tags: ["kids", "clips", "lowstock"],
    images: ["/images/cat-kids-fancy.jpg"],
  },
  {
    id: "22222222-2222-4222-8222-000000000011",
    category_id: SEED_CATEGORIES[5].id,
    name: "Blush Velvet Keepsake Gift Hamper",
    slug: "blush-velvet-keepsake-gift-hamper",
    sku: "NFS-GF-001",
    barcode: "8901000600016",
    short_description: "Velvet gift box with silver ribbon, rose candle & jewellery case.",
    description:
      "Ready-to-gift luxury hamper curated with a hand-poured damask rose soy candle, zip velvet jewellery organizer, and silver ribbon wrapping.",
    price_paise: 219900,
    purchase_price_paise: 108000,
    discount_type: "percent",
    discount_value: 12,
    gst_percent: 18,
    stock_qty: 15,
    min_stock_qty: 5,
    is_featured: true,
    tags: ["hamper", "candle", "gift"],
    images: ["/images/cat-gift-items.jpg", "/images/promo-banner.jpg"],
  },
  {
    id: "22222222-2222-4222-8222-000000000012",
    category_id: SEED_CATEGORIES[5].id,
    name: "Silver Ribbon Bridal Gift Basket",
    slug: "silver-ribbon-bridal-gift-basket",
    sku: "NFS-GF-002",
    barcode: "8901000600023",
    short_description: "Woven linen basket with pearl headband, clips & engraved silver box.",
    description:
      "Thoughtfully assembled boutique trousseau hamper ideal for bridal showers, anniversaries, and festive corporate gifting.",
    price_paise: 249900,
    purchase_price_paise: 125000,
    discount_type: "flat",
    discount_value: 25000,
    gst_percent: 18,
    stock_qty: 3,
    min_stock_qty: 5,
    is_featured: false,
    tags: ["bridal", "basket", "luxury"],
    images: ["/images/promo-banner.jpg", "/images/cat-gift-items.jpg"],
  },
];

export function buildInitialCategories(): Category[] {
  const now = new Date().toISOString();
  return SEED_CATEGORIES.map((c) => ({
    ...c,
    image_public_id: null,
    is_active: true,
    created_at: now,
    updated_at: now,
  }));
}
