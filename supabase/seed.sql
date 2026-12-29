-- ============================================================================
-- NILA FANCY STORE — Seed Data (Categories, Products, Settings, CMS, Suppliers)
-- Run via Supabase SQL Editor AFTER running migrations 0001–0003.
-- For the initial ADMIN login (ADMIN / 1234 hashed with scrypt), run:
--   npx tsx scripts/seed-supabase.ts
-- ============================================================================

INSERT INTO store_settings (
  id, store_name, tagline, logo_url, phone, whatsapp_number, email, address,
  opening_hours, delivery_charge_paise, free_delivery_threshold_paise, min_order_paise,
  default_gst_percent, upi_id, upi_account_name, enable_upi_qr, enable_cod, enable_pay_at_store,
  theme_primary, theme_secondary, theme_accent, seo_title, seo_description
) VALUES (
  1,
  'NILA FANCY STORE',
  'Shop • Shine • Smile',
  '/images/nila-logo.png',
  '+91 98765 43210',
  '919876543210',
  'hello@nilafancystore.in',
  '42 Blossom Arcade, Main Market Road, T. Nagar, Chennai, Tamil Nadu 600017',
  'Mon – Sun: 10:00 AM – 9:00 PM',
  6000,
  99900,
  19900,
  12.00,
  'nilafancystore@upi',
  'NILA FANCY STORE',
  TRUE,
  TRUE,
  TRUE,
  '#D94B7F',
  '#FCEEF3',
  '#CFD5DC',
  'NILA FANCY STORE | Hair Accessories, Jewellery, Cosmetics & Gift Items',
  'Discover curated hair accessories, cosmetics, silver jewellery, pearl bags, kids fancy items, and luxury gift hampers at NILA FANCY STORE.'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO website_content (key, content) VALUES
  ('hero', '{
    "eyebrow": "New Season Boutique Edit",
    "title": "Soft Blush, Shimmering Silver & Everyday Glamour",
    "subtitle": "Handpicked hair accessories, radiant cosmetics, sterling-finish jewellery, evening bags, and keepsake gifts curated for women and little princesses.",
    "ctaLabel": "Shop Collection",
    "ctaHref": "/shop",
    "secondaryLabel": "Explore Categories",
    "secondaryHref": "/categories",
    "bannerUrl": "/images/nila-brand-banner.jpg"
  }'::jsonb),
  ('promo', '{
    "eyebrow": "Curated Gift Hampers",
    "title": "Wrap Every Celebration in Velvet & Silver",
    "subtitle": "Complimentary satin ribbon wrapping on gift boxes above ₹999. Ideal for birthdays, weddings, and festive gifting.",
    "ctaLabel": "Shop Gift Items",
    "ctaHref": "/categories/gift-items",
    "bannerUrl": "/images/promo-banner.jpg"
  }'::jsonb),
  ('announcement', '{
    "enabled": true,
    "text": "Free shipping on orders above ₹999 • Pay easily via UPI QR, Cash on Delivery, or Store Pickup"
  }'::jsonb),
  ('about', '{
    "title": "About NILA FANCY STORE",
    "story": "Born from a love of delicate craftsmanship and joyful everyday styling, NILA FANCY STORE brings together boutique-quality hair accessories, skin-loving cosmetics, silver-toned jewellery, statement bags, kids fancy sets, and thoughtful gift hampers — both online and at our retail counter.",
    "highlights": [
      {"title": "Curated Quality", "description": "Every clip, clasp, and pearl is checked by hand before packing."},
      {"title": "Boutique Pricing", "description": "Luxury aesthetics priced honestly for everyday celebrations."},
      {"title": "In-Store & Online", "description": "Instant POS billing in-store and smooth pan-India delivery online."}
    ]
  }'::jsonb),
  ('footer', '{
    "description": "Your premier destination for refined hair accessories, cosmetics, jewellery, evening bags, kids fancy treasures, and curated gift boxes.",
    "copyright": "© 2026 NILA FANCY STORE. All rights reserved."
  }'::jsonb),
  ('navigation', '{
    "links": [
      {"label": "Home", "href": "/"},
      {"label": "Shop", "href": "/shop"},
      {"label": "Categories", "href": "/categories"},
      {"label": "Track Order", "href": "/track-order"},
      {"label": "About", "href": "/about"},
      {"label": "Contact", "href": "/contact"}
    ]
  }'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO categories (name, slug, description, image_url, sort_order, is_active) VALUES
  ('Hair Accessories', 'hair-accessories', 'Pearl claw clips, crystal tiaras, silk scrunchies & bridal pins.', '/images/cat-hair-accessories.jpg', 1, TRUE),
  ('Cosmetics', 'cosmetics', 'Velvet lip tints, rose blush compacts, serums & pastel brushes.', '/images/cat-cosmetics.jpg', 2, TRUE),
  ('Jewellery', 'jewellery', 'Oxidized silver jhumkas, crystal pendants & pearl bangles.', '/images/cat-jewellery.jpg', 3, TRUE),
  ('Bags', 'bags', 'Quilted mini crossbodies, pearl clutches & party slings.', '/images/cat-bags.jpg', 4, TRUE),
  ('Kids Fancy Items', 'kids-fancy-items', 'Tulle bow headbands, butterfly clips & princess charm sets.', '/images/cat-kids-fancy.jpg', 5, TRUE),
  ('Gift Items', 'gift-items', 'Velvet keepsake hampers, scented candles & jewellery boxes.', '/images/cat-gift-items.jpg', 6, TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO suppliers (name, contact_person, phone, email, address, gst_number) VALUES
  ('Blossom Pearl Wholesalers', 'Meena Sundaram', '+91 98401 11223', 'orders@blossompearl.in', 'Parry''s Corner, Chennai', '33AABCB1234F1Z5'),
  ('LuxeBeauty Distributors', 'Karthik Rajan', '+91 98402 33445', 'sales@luxebeauty.in', 'Commercial Street, Bengaluru', '29AABCL5678G1Z2'),
  ('SilverCraft Artisans', 'Priya Nair', '+91 98403 55667', 'priya@silvercraft.in', 'Johari Bazaar, Jaipur', '08AABCS9012H1Z8')
ON CONFLICT DO NOTHING;

-- Insert products referencing category slugs
WITH cats AS (SELECT id, slug FROM categories)
INSERT INTO products (
  category_id, name, slug, sku, barcode, short_description, description,
  price_paise, purchase_price_paise, discount_type, discount_value, gst_percent,
  stock_qty, min_stock_qty, is_featured, is_active, tags
) VALUES
  ((SELECT id FROM cats WHERE slug='hair-accessories'), 'Blush Satin Pearl Claw Set', 'blush-satin-pearl-claw-set', 'NFS-HA-001', '8901000100011',
   'Hand-beaded blush satin claw clips with crystal pins & silk scrunchies.', 'Elevate daily hair styling with this curated 5-piece set featuring two pearl-trimmed blush satin claw clips, three crystal bobby pins, and two gentle mulberry silk scrunchies.',
   54900, 26000, 'percent', 10, 12.00, 42, 8, TRUE, TRUE, ARRAY['pearl','bridal','bestseller']),
  ((SELECT id FROM cats WHERE slug='hair-accessories'), 'Celestial Crystal Bridal Tiara', 'celestial-crystal-bridal-tiara', 'NFS-HA-002', '8901000100028',
   'Rhodium-finished silver floral tiara studded with zirconia and freshwater pearls.', 'Lightweight and flexible silver-toned tiara encrusted with marquise crystals and dainty seed pearls. Perfect for weddings, receptions, and milestone celebrations.',
   129900, 62000, 'percent', 15, 12.00, 14, 5, TRUE, TRUE, ARRAY['tiara','bridal','silver']),
  ((SELECT id FROM cats WHERE slug='cosmetics'), 'Rose Velvet Lip Gloss Trio', 'rose-velvet-lip-gloss-trio', 'NFS-CO-001', '8901000200018',
   'Three hydrating rose-nude velvet gloss shades with brushed silver caps.', 'Non-sticky botanical oil formula enriched with vitamin E. Includes Petal Pink, Warm Mauve, and Soft Rosewater shades suited for Indian skin tones.',
   89900, 41000, 'percent', 12, 18.00, 36, 10, TRUE, TRUE, ARRAY['lipgloss','gift','bestseller']),
  ((SELECT id FROM cats WHERE slug='cosmetics'), 'Dewy Rose Blush & Brush Edit', 'dewy-rose-blush-brush-edit', 'NFS-CO-002', '8901000200025',
   'Silky rose-gold shimmer compact paired with matte lipstick and serum glow.', 'Create a luminous soft-focus complexion with our finely milled pressed shimmer blush, velvet matte lipstick, rosewater radiance serum, and ultra-soft pastel brush trio.',
   149900, 74000, 'flat', 15000, 18.00, 18, 6, TRUE, TRUE, ARRAY['blush','makeup','luxury']),
  ((SELECT id FROM cats WHERE slug='jewellery'), 'Oxidized Silver Pearl Jhumkas', 'oxidized-silver-pearl-jhumkas', 'NFS-JW-001', '8901000300015',
   'Handcrafted antique silver jhumka earrings with clustered ivory pearl drops.', 'Feather-light floral carved bell jhumkas finished in premium oxidized silver plating with cascading pearl droplets. Hypoallergenic push-back closure.',
   64900, 29000, 'percent', 10, 3.00, 28, 6, TRUE, TRUE, ARRAY['jhumka','silver','ethnic']),
  ((SELECT id FROM cats WHERE slug='jewellery'), 'Silver Halo Pendant & Bangle Set', 'silver-halo-pendant-bangle-set', 'NFS-JW-002', '8901000300022',
   'Two-tone silver & rose-gold pendant, solitaire studs, and twin pearl bangles.', 'Refined modern elegance for office-to-evening wear. Tarnish-resistant rhodium polish paired with luminous imitation pearls.',
   169900, 82000, 'percent', 15, 3.00, 16, 4, TRUE, TRUE, ARRAY['necklace','bangles','pearl']),
  ((SELECT id FROM cats WHERE slug='bags'), 'Ivory Pearl Evening Clutch', 'ivory-pearl-evening-clutch', 'NFS-BG-001', '8901000400012',
   'Hand-woven pearl beaded clutch with silver kiss-lock clasp and chain strap.', 'Show-stopping ivory pearl-encrusted party clutch lined in blush satin. Comes with a detachable silver crossbody chain and fits modern smartphones.',
   189900, 95000, 'percent', 10, 18.00, 12, 4, TRUE, TRUE, ARRAY['clutch','pearl','party']),
  ((SELECT id FROM cats WHERE slug='bags'), 'Quilted Blush Mini Crossbody', 'quilted-blush-mini-crossbody', 'NFS-BG-002', '8901000400029',
   'Vegan leather quilted pink mini bag featuring brushed silver turn-lock.', 'Chic compact silhouette crafted from buttery matte blush vegan leather with polished silver hardware and chain-woven shoulder strap.',
   159900, 79000, 'flat', 20000, 18.00, 9, 4, TRUE, TRUE, ARRAY['crossbody','pink','trending']),
  ((SELECT id FROM cats WHERE slug='kids-fancy-items'), 'Princess Tulle Bow & Tiara Box', 'princess-tulle-bow-tiara-box', 'NFS-KF-001', '8901000500019',
   'Soft tulle bow headbands, sparkling butterfly clips, tiara & charm bracelets.', 'Gentle satin-wrapped headbands and pinch-free butterfly clips designed for tender comfort during birthday parties and festive dress-up.',
   74900, 32000, 'percent', 10, 12.00, 30, 6, TRUE, TRUE, ARRAY['kids','butterfly','party']),
  ((SELECT id FROM cats WHERE slug='kids-fancy-items'), 'Sparkle Butterfly Clip Collection', 'sparkle-butterfly-clip-collection', 'NFS-KF-002', '8901000500026',
   'Set of 6 pastel crystal butterfly clips with matching beaded bracelets.', 'Lightweight enamel and rhinestone butterfly hair clips paired with stretchable rose-quartz toned pearl bracelets.',
   42900, 18000, 'none', 0, 12.00, 4, 6, FALSE, TRUE, ARRAY['kids','clips','lowstock']),
  ((SELECT id FROM cats WHERE slug='gift-items'), 'Blush Velvet Keepsake Gift Hamper', 'blush-velvet-keepsake-gift-hamper', 'NFS-GF-001', '8901000600016',
   'Velvet gift box tied with silver ribbon, rose candle & travel jewellery case.', 'Ready-to-gift luxury hamper curated with a hand-poured damask rose soy candle, zip velvet jewellery organizer, and silver ribbon wrapping.',
   219900, 108000, 'percent', 12, 18.00, 15, 5, TRUE, TRUE, ARRAY['hamper','candle','gift']),
  ((SELECT id FROM cats WHERE slug='gift-items'), 'Silver Ribbon Bridal Gift Basket', 'silver-ribbon-bridal-gift-basket', 'NFS-GF-002', '8901000600023',
   'Woven linen basket with pearl headband, hair clips & engraved silver box.', 'Thoughtfully assembled boutique trousseau hamper ideal for bridal showers, anniversaries, and festive corporate gifting.',
   249900, 125000, 'flat', 25000, 18.00, 3, 5, FALSE, TRUE, ARRAY['bridal','basket','luxury'])
ON CONFLICT (slug) DO NOTHING;

-- Attach primary images
INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
SELECT p.id, v.url, p.name, 0, TRUE
FROM (VALUES
  ('blush-satin-pearl-claw-set', '/images/cat-hair-accessories.jpg'),
  ('celestial-crystal-bridal-tiara', '/images/prod-pearl-tiara.jpg'),
  ('rose-velvet-lip-gloss-trio', '/images/prod-lip-tint-set.jpg'),
  ('dewy-rose-blush-brush-edit', '/images/cat-cosmetics.jpg'),
  ('oxidized-silver-pearl-jhumkas', '/images/prod-silver-jhumka.jpg'),
  ('silver-halo-pendant-bangle-set', '/images/cat-jewellery.jpg'),
  ('ivory-pearl-evening-clutch', '/images/prod-pearl-clutch.jpg'),
  ('quilted-blush-mini-crossbody', '/images/cat-bags.jpg'),
  ('princess-tulle-bow-tiara-box', '/images/cat-kids-fancy.jpg'),
  ('sparkle-butterfly-clip-collection', '/images/cat-kids-fancy.jpg'),
  ('blush-velvet-keepsake-gift-hamper', '/images/cat-gift-items.jpg'),
  ('silver-ribbon-bridal-gift-basket', '/images/promo-banner.jpg')
) AS v(slug, url)
JOIN products p ON p.slug = v.slug
WHERE NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id);
