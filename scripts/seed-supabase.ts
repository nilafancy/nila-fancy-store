import { createClient } from "@supabase/supabase-js";
import { hashPassword } from "../src/lib/security";
import {
  DEFAULT_STORE_SETTINGS,
  DEFAULT_WEBSITE_CONTENT,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_SUPPLIERS,
} from "../src/lib/db/defaults";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    process.exit(1);
  }

  const sb = createClient(url, serviceKey, { auth: { persistSession: false } });
  console.log("Seeding NILA FANCY STORE in Supabase...");

  // 1. Admin profile (default ADMIN / 1234 — change immediately after login!)
  const adminUsername = process.env.INITIAL_ADMIN_USERNAME || "ADMIN";
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || "1234";
  const { error: adminErr } = await sb.from("admin_profiles").upsert(
    {
      username: adminUsername,
      password_hash: hashPassword(adminPassword),
      full_name: "Store Administrator",
      email: "admin@nilafancystore.in",
      role: "super_admin",
      is_active: true,
    },
    { onConflict: "username" }
  );
  if (adminErr) throw adminErr;
  console.log(`✓ Admin profile ensured (${adminUsername})`);

  // 2. Store settings
  await sb.from("store_settings").upsert({ ...DEFAULT_STORE_SETTINGS, id: 1 }, { onConflict: "id" });
  console.log("✓ Store settings seeded");

  // 3. Website content
  for (const [key, content] of Object.entries(DEFAULT_WEBSITE_CONTENT)) {
    await sb.from("website_content").upsert({ key, content }, { onConflict: "key" });
  }
  console.log("✓ Website CMS content seeded");

  // 4. Categories
  for (const cat of SEED_CATEGORIES) {
    await sb.from("categories").upsert({ ...cat, is_active: true }, { onConflict: "slug" });
  }
  console.log("✓ Categories seeded");

  // 5. Suppliers
  for (const sup of SEED_SUPPLIERS) {
    await sb.from("suppliers").upsert(sup, { onConflict: "id" });
  }
  console.log("✓ Suppliers seeded");

  // 6. Products & images
  const { data: catRows } = await sb.from("categories").select("id, slug");
  const catBySlug = new Map((catRows || []).map((c: { id: string; slug: string }) => [c.slug, c.id]));

  for (const p of SEED_PRODUCTS) {
    const seedCat = SEED_CATEGORIES.find((c) => c.id === p.category_id);
    const realCatId = seedCat ? catBySlug.get(seedCat.slug) : null;
    const { data: existing } = await sb.from("products").select("id").eq("sku", p.sku).maybeSingle();
    if (existing) continue;

    const { data: created, error } = await sb
      .from("products")
      .insert({
        category_id: realCatId || null,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        barcode: p.barcode,
        short_description: p.short_description,
        description: p.description,
        price_paise: p.price_paise,
        purchase_price_paise: p.purchase_price_paise,
        discount_type: p.discount_type,
        discount_value: p.discount_value,
        gst_percent: p.gst_percent,
        stock_qty: p.stock_qty,
        min_stock_qty: p.min_stock_qty,
        is_featured: p.is_featured,
        is_active: true,
        tags: p.tags,
      })
      .select()
      .single();
    if (error) throw error;

    await sb.from("product_images").insert(
      p.images.map((url, idx) => ({
        product_id: created.id,
        url,
        alt_text: p.name,
        sort_order: idx,
        is_primary: idx === 0,
      }))
    );

    if (p.variants?.length) {
      await sb.from("product_variants").insert(
        p.variants.map((v) => ({
          product_id: created.id,
          name: v.name,
          sku: v.sku,
          price_paise: v.price_paise,
          stock_qty: v.stock_qty,
          attributes: v.attributes,
        }))
      );
    }
  }
  console.log("✓ Products, images, and variants seeded");
  console.log("Done! Remember to change the default admin password immediately after first login.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
