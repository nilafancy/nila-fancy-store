import crypto from "crypto";
import { getSupabaseAdmin } from "../supabase/server";
import type {
  AdminProfile,
  AuditLog,
  Category,
  Customer,
  InventoryMovement,
  Order,
  OrderStatus,
  Payment,
  Product,
  Purchase,
  ReturnRecord,
  StoreSettings,
  Supplier,
  WebsiteContentMap,
} from "../types";
import { extractInclusiveGstPaise, getDiscountedPricePaise } from "../money";
import { generateCode, slugify } from "../utils";
import { DEFAULT_STORE_SETTINGS, DEFAULT_WEBSITE_CONTENT } from "./defaults";

/**
 * Production Supabase PostgreSQL data access layer.
 * Uses server-only SUPABASE_SERVICE_ROLE_KEY and calls atomic RPCs.
 */
export const supabaseDb = {
  async logAudit(entry: Omit<AuditLog, "id" | "created_at">) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from("audit_logs").insert(entry).select().single();
    if (error) console.error("Audit log error:", error.message);
    return data as AuditLog;
  },
  async getAuditLogs(limit = 100): Promise<AuditLog[]> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data || []) as AuditLog[];
  },
  async clearAuditLogs(): Promise<number> {
    const sb = getSupabaseAdmin();
    const { count, error } = await sb
      .from("audit_logs")
      .delete({ count: "exact" })
      .not("id", "is", null);
    if (error) throw new Error(error.message);
    return count ?? 0;
  },

  async checkLoginRateLimit(key: string): Promise<{ allowed: boolean; retryAfterSec: number }> {
    const sb = getSupabaseAdmin();
    const { data } = await sb.from("login_attempts").select("*").eq("key", key).maybeSingle();
    if (!data) return { allowed: true, retryAfterSec: 0 };
    const now = Date.now();
    if (data.locked_until && new Date(data.locked_until).getTime() > now) {
      return {
        allowed: false,
        retryAfterSec: Math.ceil((new Date(data.locked_until).getTime() - now) / 1000),
      };
    }
    return { allowed: true, retryAfterSec: 0 };
  },
  async recordLoginFailure(key: string): Promise<void> {
    const sb = getSupabaseAdmin();
    const now = Date.now();
    const { data } = await sb.from("login_attempts").select("*").eq("key", key).maybeSingle();
    if (!data || now - new Date(data.window_start).getTime() > 15 * 60 * 1000) {
      await sb.from("login_attempts").upsert({
        key,
        attempts: 1,
        window_start: new Date(now).toISOString(),
        locked_until: null,
      });
    } else {
      const attempts = (data.attempts || 0) + 1;
      await sb
        .from("login_attempts")
        .update({
          attempts,
          locked_until: attempts >= 5 ? new Date(now + 15 * 60 * 1000).toISOString() : null,
        })
        .eq("key", key);
    }
  },
  async clearLoginAttempts(key: string): Promise<void> {
    await getSupabaseAdmin().from("login_attempts").delete().eq("key", key);
  },

  async findAdminByUsername(username: string): Promise<AdminProfile | null> {
    const { data } = await getSupabaseAdmin()
      .from("admin_profiles")
      .select("*")
      .ilike("username", username.trim())
      .maybeSingle();
    return (data as AdminProfile) || null;
  },
  async findAdminById(id: string): Promise<AdminProfile | null> {
    const { data } = await getSupabaseAdmin()
      .from("admin_profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return (data as AdminProfile) || null;
  },
  async listAdmins(): Promise<Omit<AdminProfile, "password_hash">[]> {
    const { data, error } = await getSupabaseAdmin()
      .from("admin_profiles")
      .select("id, username, full_name, email, role, is_active, last_login_at, created_at, updated_at")
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []) as Omit<AdminProfile, "password_hash">[];
  },
  async updateAdmin(id: string, patch: Partial<AdminProfile>): Promise<AdminProfile | null> {
    const { data, error } = await getSupabaseAdmin()
      .from("admin_profiles")
      .update(patch)
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as AdminProfile;
  },
  async createAdmin(data: Omit<AdminProfile, "id" | "created_at" | "updated_at" | "last_login_at">): Promise<AdminProfile> {
    const { data: created, error } = await getSupabaseAdmin()
      .from("admin_profiles")
      .insert(data)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return created as AdminProfile;
  },
  async deleteAdmin(id: string): Promise<boolean> {
    const { data, error } = await getSupabaseAdmin()
      .from("admin_profiles")
      .delete()
      .eq("id", id)
      .select("id");
    if (error) throw new Error(error.message);
    return (data || []).length > 0;
  },

  async findCustomerByEmail(email: string): Promise<Customer | null> {
    const { data } = await getSupabaseAdmin()
      .from("customers")
      .select("*")
      .ilike("email", email.trim())
      .maybeSingle();
    return (data as Customer) || null;
  },
  async findCustomerById(id: string): Promise<Customer | null> {
    const { data } = await getSupabaseAdmin()
      .from("customers")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return (data as Customer) || null;
  },
  async listCustomers(): Promise<Customer[]> {
    const { data, error } = await getSupabaseAdmin()
      .from("customers")
      .select("id, name, email, phone, address_line1, address_line2, city, state, pincode, notes, is_active, created_at, updated_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as Customer[];
  },
  async createCustomer(input: {
    name: string;
    email: string | null;
    phone: string | null;
    password_hash?: string | null;
    address_line1?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
  }): Promise<Customer> {
    const { data, error } = await getSupabaseAdmin()
      .from("customers")
      .insert({
        ...input,
        email: input.email ? input.email.trim().toLowerCase() : null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Customer;
  },
  async updateCustomer(id: string, patch: Partial<Customer>): Promise<Customer | null> {
    const { data, error } = await getSupabaseAdmin()
      .from("customers")
      .update(patch)
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Customer;
  },

  async getWishlistProductIds(customerId: string): Promise<string[]> {
    const { data } = await getSupabaseAdmin()
      .from("wishlist_items")
      .select("product_id")
      .eq("customer_id", customerId);
    return (data || []).map((r: { product_id: string }) => r.product_id);
  },
  async toggleWishlist(customerId: string, productId: string): Promise<{ saved: boolean }> {
    const sb = getSupabaseAdmin();
    const { data } = await sb
      .from("wishlist_items")
      .select("id")
      .eq("customer_id", customerId)
      .eq("product_id", productId)
      .maybeSingle();
    if (data) {
      await sb.from("wishlist_items").delete().eq("id", data.id);
      return { saved: false };
    }
    await sb.from("wishlist_items").insert({ customer_id: customerId, product_id: productId });
    return { saved: true };
  },

  async listCategories(onlyActive = false): Promise<Category[]> {
    let q = getSupabaseAdmin()
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    if (onlyActive) q = q.eq("is_active", true);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data || []) as Category[];
  },
  async getCategoryBySlug(slug: string): Promise<Category | null> {
    const { data } = await getSupabaseAdmin()
      .from("categories")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    return (data as Category) || null;
  },
  async createCategory(input: Omit<Category, "id" | "created_at" | "updated_at">): Promise<Category> {
    const { data, error } = await getSupabaseAdmin()
      .from("categories")
      .insert({ ...input, slug: input.slug || slugify(input.name) })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Category;
  },
  async updateCategory(id: string, patch: Partial<Category>): Promise<Category | null> {
    const { data, error } = await getSupabaseAdmin()
      .from("categories")
      .update(patch)
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Category;
  },
  async deleteCategory(id: string): Promise<boolean> {
    const { error } = await getSupabaseAdmin().from("categories").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return true;
  },

  async listProducts(filters?: {
    onlyActive?: boolean;
    includeArchived?: boolean;
    categorySlug?: string;
    categoryId?: string;
    featured?: boolean;
    search?: string;
    sort?: "newest" | "price_asc" | "price_desc" | "name";
    lowStock?: boolean;
  }): Promise<Product[]> {
    const sb = getSupabaseAdmin();
    let q = sb
      .from("products")
      .select("*, category:categories(*), images:product_images(*), variants:product_variants(*)");

    if (!filters?.includeArchived) q = q.eq("is_archived", false);
    if (filters?.onlyActive) q = q.eq("is_active", true);
    if (filters?.featured) q = q.eq("is_featured", true);
    if (filters?.categoryId) q = q.eq("category_id", filters.categoryId);
    if (filters?.categorySlug && filters.categorySlug !== "all") {
      const cat = await this.getCategoryBySlug(filters.categorySlug);
      if (!cat) return [];
      q = q.eq("category_id", cat.id);
    }
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    let list = (data || []) as Product[];

    if (filters?.lowStock) list = list.filter((p) => p.stock_qty <= p.min_stock_qty);
    if (filters?.search) {
      const term = filters.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.sku.toLowerCase().includes(term) ||
          (p.barcode && p.barcode.toLowerCase().includes(term)) ||
          (p.short_description && p.short_description.toLowerCase().includes(term))
      );
    }
    if (filters?.sort === "price_asc") {
      list.sort(
        (a, b) =>
          getDiscountedPricePaise(a.price_paise, a.discount_type, a.discount_value) -
          getDiscountedPricePaise(b.price_paise, b.discount_type, b.discount_value)
      );
    } else if (filters?.sort === "price_desc") {
      list.sort(
        (a, b) =>
          getDiscountedPricePaise(b.price_paise, b.discount_type, b.discount_value) -
          getDiscountedPricePaise(a.price_paise, a.discount_type, a.discount_value)
      );
    } else if (filters?.sort === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return list;
  },

  async getProductById(id: string): Promise<Product | null> {
    const { data } = await getSupabaseAdmin()
      .from("products")
      .select("*, category:categories(*), images:product_images(*), variants:product_variants(*)")
      .eq("id", id)
      .maybeSingle();
    return (data as Product) || null;
  },
  async getProductBySlug(slug: string): Promise<Product | null> {
    const { data } = await getSupabaseAdmin()
      .from("products")
      .select("*, category:categories(*), images:product_images(*), variants:product_variants(*)")
      .eq("slug", slug)
      .eq("is_archived", false)
      .maybeSingle();
    return (data as Product) || null;
  },
  async findProductByBarcodeOrSku(code: string): Promise<Product | null> {
    const trimmed = code.trim();
    const { data } = await getSupabaseAdmin()
      .from("products")
      .select("*, category:categories(*), images:product_images(*), variants:product_variants(*)")
      .eq("is_archived", false)
      .or(`barcode.eq.${trimmed},sku.ilike.${trimmed}`)
      .limit(1)
      .maybeSingle();
    return (data as Product) || null;
  },

  async createProduct(input: {
    category_id?: string | null;
    name: string;
    slug?: string;
    sku: string;
    barcode?: string | null;
    short_description?: string | null;
    description?: string | null;
    price_paise: number;
    purchase_price_paise: number;
    discount_type: Product["discount_type"];
    discount_value: number;
    gst_percent: number;
    stock_qty: number;
    min_stock_qty: number;
    unit: string;
    is_featured: boolean;
    is_active: boolean;
    tags: string[];
    images?: { url: string; public_id?: string | null; alt_text?: string | null; is_primary?: boolean }[];
    variants?: { name: string; sku?: string | null; barcode?: string | null; price_paise?: number | null; stock_qty: number; attributes: Record<string, string>; is_active: boolean }[];
    adminId?: string | null;
  }): Promise<Product> {
    const sb = getSupabaseAdmin();
    const { images, variants, adminId, ...row } = input;
    const slug = `${row.slug ? slugify(row.slug) : slugify(row.name)}-${Math.random().toString(36).slice(2, 5)}`;
    const { data: created, error } = await sb
      .from("products")
      .insert({ ...row, slug })
      .select()
      .single();
    if (error) throw new Error(error.message);

    if (images?.length) {
      await sb.from("product_images").insert(
        images.map((img, idx) => ({
          product_id: created.id,
          url: img.url,
          public_id: img.public_id ?? null,
          alt_text: img.alt_text ?? row.name,
          sort_order: idx,
          is_primary: img.is_primary ?? idx === 0,
        }))
      );
    }
    if (variants?.length) {
      await sb.from("product_variants").insert(
        variants.map((v) => ({
          product_id: created.id,
          name: v.name,
          sku: v.sku || null,
          barcode: v.barcode || null,
          price_paise: v.price_paise ?? null,
          stock_qty: v.stock_qty,
          attributes: v.attributes || {},
          is_active: v.is_active ?? true,
        }))
      );
    }
    if (row.stock_qty > 0) {
      await sb.from("inventory_movements").insert({
        product_id: created.id,
        movement_type: "stock_in",
        quantity_delta: row.stock_qty,
        previous_qty: 0,
        new_qty: row.stock_qty,
        reference_type: "product_create",
        reference_id: row.sku,
        reason: "Initial stock on product creation",
        created_by: adminId ?? null,
      });
    }
    return (await this.getProductById(created.id))!;
  },

  async updateProduct(
    id: string,
    patch: Partial<Omit<Product, "id" | "created_at" | "category" | "images" | "variants">> & {
      images?: { url: string; public_id?: string | null; alt_text?: string | null; is_primary?: boolean }[];
      variants?: { id?: string; name: string; sku?: string | null; barcode?: string | null; price_paise?: number | null; stock_qty: number; attributes: Record<string, string>; is_active: boolean }[];
    }
  ): Promise<Product | null> {
    const sb = getSupabaseAdmin();
    const { images, variants, ...scalar } = patch;
    if (Object.keys(scalar).length) {
      const { error } = await sb.from("products").update(scalar).eq("id", id);
      if (error) throw new Error(error.message);
    }
    if (images !== undefined) {
      await sb.from("product_images").delete().eq("product_id", id);
      if (images.length) {
        const hasPrimary = images.some((i) => i.is_primary);
        await sb.from("product_images").insert(
          images.map((img, idx) => ({
            product_id: id,
            url: img.url,
            public_id: img.public_id ?? null,
            alt_text: img.alt_text ?? "",
            sort_order: idx,
            is_primary: hasPrimary ? Boolean(img.is_primary) : idx === 0,
          }))
        );
      }
    }
    if (variants !== undefined) {
      await sb.from("product_variants").delete().eq("product_id", id);
      if (variants.length) {
        await sb.from("product_variants").insert(
          variants.map((v) => ({
            id: v.id || crypto.randomUUID(),
            product_id: id,
            name: v.name,
            sku: v.sku || null,
            barcode: v.barcode || null,
            price_paise: v.price_paise ?? null,
            stock_qty: v.stock_qty,
            attributes: v.attributes || {},
            is_active: v.is_active ?? true,
          }))
        );
      }
    }
    return this.getProductById(id);
  },

  async archiveProduct(id: string): Promise<boolean> {
    const { error } = await getSupabaseAdmin()
      .from("products")
      .update({ is_archived: true, is_active: false })
      .eq("id", id);
    if (error) throw new Error(error.message);
    return true;
  },

  async adjustStock(params: {
    product_id: string;
    variant_id?: string | null;
    movement_type: "stock_in" | "stock_out" | "adjustment";
    quantity: number;
    reason: string;
    adminId?: string | null;
  }): Promise<Product> {
    const sb = getSupabaseAdmin();
    const product = await this.getProductById(params.product_id);
    if (!product) throw new Error("Product not found");
    const delta =
      params.movement_type === "stock_in"
        ? params.quantity
        : params.movement_type === "stock_out"
          ? -params.quantity
          : params.quantity - product.stock_qty;

    const { error } = await sb.rpc("adjust_stock_atomic", {
      p_product_id: params.product_id,
      p_variant_id: params.variant_id || null,
      p_delta: delta,
      p_movement_type: params.movement_type,
      p_reason: params.reason,
      p_reference_type: "manual",
      p_reference_id: null,
      p_admin_id: params.adminId || null,
    });
    if (error) throw new Error(error.message);
    return (await this.getProductById(params.product_id))!;
  },

  async listInventoryMovements(limit = 200): Promise<InventoryMovement[]> {
    const { data, error } = await getSupabaseAdmin()
      .from("inventory_movements")
      .select("*, product:products(name, sku)")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data || []).map((m: InventoryMovement & { product?: { name?: string; sku?: string } }) => ({
      ...m,
      product_name: m.product?.name || "Deleted",
      sku: m.product?.sku || "-",
    }));
  },

  async listSuppliers(): Promise<Supplier[]> {
    const { data, error } = await getSupabaseAdmin().from("suppliers").select("*").order("name");
    if (error) throw new Error(error.message);
    return (data || []) as Supplier[];
  },
  async createSupplier(input: Omit<Supplier, "id" | "created_at" | "updated_at">): Promise<Supplier> {
    const { data, error } = await getSupabaseAdmin().from("suppliers").insert(input).select().single();
    if (error) throw new Error(error.message);
    return data as Supplier;
  },
  async updateSupplier(id: string, patch: Partial<Supplier>): Promise<Supplier | null> {
    const { data, error } = await getSupabaseAdmin()
      .from("suppliers")
      .update(patch)
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Supplier;
  },

  async listPurchases(): Promise<Purchase[]> {
    const { data, error } = await getSupabaseAdmin()
      .from("purchases")
      .select("*, supplier:suppliers(name), items:purchase_items(*, product:products(name))")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    type RawItem = NonNullable<Purchase["items"]>[number] & { product?: { name?: string } };
    type RawPurchase = Omit<Purchase, "items"> & { supplier?: { name?: string }; items?: RawItem[] };
    return ((data || []) as RawPurchase[]).map((p) => ({
      ...p,
      supplier_name: p.supplier?.name || "Direct",
      items: (p.items || []).map((i) => ({ ...i, product_name: i.product?.name || "Product" })),
    }));
  },

  async createPurchase(input: {
    supplier_id?: string | null;
    invoice_ref?: string | null;
    purchase_date?: string;
    payment_status: "paid" | "pending" | "partial";
    notes?: string | null;
    items: { product_id: string; variant_id?: string | null; quantity: number; unit_cost_paise: number; gst_percent: number }[];
    adminId?: string | null;
  }): Promise<Purchase> {
    const sb = getSupabaseAdmin();
    const purchaseNumber = generateCode("PUR");
    let subtotal = 0;
    let gstTotal = 0;
    for (const item of input.items) {
      const sub = item.unit_cost_paise * item.quantity;
      subtotal += sub;
      gstTotal += Math.round((sub * item.gst_percent) / 100);
    }
    const { data: purchase, error } = await sb
      .from("purchases")
      .insert({
        purchase_number: purchaseNumber,
        supplier_id: input.supplier_id || null,
        invoice_ref: input.invoice_ref || null,
        purchase_date: input.purchase_date || new Date().toISOString().slice(0, 10),
        subtotal_paise: subtotal,
        gst_paise: gstTotal,
        total_paise: subtotal + gstTotal,
        payment_status: input.payment_status,
        notes: input.notes || null,
        created_by: input.adminId || null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    for (const item of input.items) {
      const lineSub = item.unit_cost_paise * item.quantity;
      const lineGst = Math.round((lineSub * item.gst_percent) / 100);
      await sb.from("purchase_items").insert({
        purchase_id: purchase.id,
        product_id: item.product_id,
        variant_id: item.variant_id || null,
        quantity: item.quantity,
        unit_cost_paise: item.unit_cost_paise,
        gst_percent: item.gst_percent,
        total_paise: lineSub + lineGst,
      });
      await sb.rpc("adjust_stock_atomic", {
        p_product_id: item.product_id,
        p_variant_id: item.variant_id || null,
        p_delta: item.quantity,
        p_movement_type: "purchase",
        p_reason: `Stock purchased (${purchaseNumber})`,
        p_reference_type: "purchase",
        p_reference_id: purchaseNumber,
        p_admin_id: input.adminId || null,
      });
      await sb
        .from("products")
        .update({ purchase_price_paise: item.unit_cost_paise })
        .eq("id", item.product_id);
    }
    return purchase as Purchase;
  },

  async createOrderAtomic(params: {
    channel: "online" | "pos";
    customer_id?: string | null;
    customer_name: string;
    customer_email?: string | null;
    customer_phone?: string | null;
    shipping_address?: string | null;
    shipping_city?: string | null;
    shipping_state?: string | null;
    shipping_pincode?: string | null;
    payment_method: Order["payment_method"];
    discount_paise?: number;
    override_gst_percent?: number | null;
    cash_received_paise?: number | null;
    cash_amount_paise?: number | null;
    upi_amount_paise?: number | null;
    transaction_ref?: string | null;
    screenshot_url?: string | null;
    screenshot_public_id?: string | null;
    notes?: string | null;
    items: { product_id: string; variant_id?: string | null; quantity: number }[];
    adminId?: string | null;
  }): Promise<Order> {
    const sb = getSupabaseAdmin();
    const settings = await this.getStoreSettings();
    let subtotal = 0;
    let totalGst = 0;
    const orderItemsPayload = [];

    for (const reqItem of params.items) {
      const p = await this.getProductById(reqItem.product_id);
      if (!p || p.is_archived) throw new Error("Product not found.");
      const variant = reqItem.variant_id
        ? p.variants?.find((v) => v.id === reqItem.variant_id)
        : undefined;
      const basePrice = variant?.price_paise ?? p.price_paise;
      const sellingUnit = getDiscountedPricePaise(basePrice, p.discount_type, p.discount_value);
      const lineTotal = sellingUnit * reqItem.quantity;
      const gstPercent =
        params.override_gst_percent !== null && params.override_gst_percent !== undefined
          ? params.override_gst_percent
          : Number(p.gst_percent);
      const lineGst = extractInclusiveGstPaise(lineTotal, gstPercent);
      subtotal += lineTotal;
      totalGst += lineGst;
      orderItemsPayload.push({
        product_id: p.id,
        variant_id: variant?.id || "",
        product_name: p.name,
        sku: variant?.sku || p.sku,
        variant_name: variant?.name || "",
        quantity: reqItem.quantity,
        unit_price_paise: sellingUnit,
        unit_cost_paise: p.purchase_price_paise,
        discount_paise: Math.max(0, basePrice - sellingUnit) * reqItem.quantity,
        gst_percent: gstPercent,
        gst_paise: lineGst,
        total_paise: lineTotal,
      });
    }

    const extraDiscount = Math.min(subtotal, Math.max(0, params.discount_paise || 0));
    const afterDiscount = Math.max(0, subtotal - extraDiscount);
    if (params.channel === "online" && afterDiscount < settings.min_order_paise) {
      throw new Error(`Minimum order value is ₹${(settings.min_order_paise / 100).toFixed(0)}.`);
    }
    const deliveryCharge =
      params.channel === "pos" || params.payment_method === "pay_at_store"
        ? 0
        : afterDiscount >= settings.free_delivery_threshold_paise
          ? 0
          : settings.delivery_charge_paise;
    const adjustedGst =
      extraDiscount > 0 && subtotal > 0 ? Math.round((totalGst * afterDiscount) / subtotal) : totalGst;
    const grandTotal = afterDiscount + deliveryCharge;

    let orderStatus: OrderStatus = "pending";
    let paymentStatus: Order["payment_status"] = "pending";
    let payStatus: Payment["status"] = "pending";
    if (params.channel === "pos") {
      orderStatus = "delivered";
      paymentStatus = "paid";
      payStatus = "approved";
    } else if (params.payment_method === "upi_qr") {
      paymentStatus = "verification_pending";
      payStatus = "verification_pending";
    }

    const orderNumber = generateCode(params.channel === "pos" ? "POS" : "NFS");
    const invoiceNumber = generateCode("INV");

    const { data: orderId, error } = await sb.rpc("create_order_atomic", {
      p_order: {
        order_number: orderNumber,
        channel: params.channel,
        customer_id: params.customer_id || "",
        customer_name: params.customer_name,
        customer_email: params.customer_email || "",
        customer_phone: params.customer_phone || "",
        shipping_address: params.shipping_address || "",
        shipping_city: params.shipping_city || "",
        shipping_state: params.shipping_state || "",
        shipping_pincode: params.shipping_pincode || "",
        subtotal_paise: subtotal,
        discount_paise: extraDiscount,
        gst_paise: adjustedGst,
        delivery_charge_paise: deliveryCharge,
        total_paise: grandTotal,
        order_status: orderStatus,
        payment_method: params.payment_method,
        payment_status: paymentStatus,
        notes: params.notes || "",
        cash_received_paise: params.cash_received_paise ?? "",
        balance_paise:
          params.channel === "pos" && params.payment_method === "cash" && params.cash_received_paise != null
            ? Math.max(0, params.cash_received_paise - grandTotal)
            : "",
      },
      p_items: orderItemsPayload,
      p_payment: {
        method: params.payment_method,
        amount_paise: grandTotal,
        cash_amount_paise:
          params.payment_method === "split"
            ? params.cash_amount_paise ?? 0
            : params.payment_method === "cash"
              ? grandTotal
              : "",
        upi_amount_paise:
          params.payment_method === "split"
            ? params.upi_amount_paise ?? 0
            : params.payment_method === "upi" || params.payment_method === "upi_qr"
              ? grandTotal
              : "",
        status: payStatus,
        transaction_ref: params.transaction_ref || "",
        screenshot_url: params.screenshot_url || "",
        screenshot_public_id: params.screenshot_public_id || "",
      },
      p_invoice_number: invoiceNumber,
      p_admin_id: params.adminId || null,
    });
    if (error) throw new Error(error.message);
    return (await this.getOrderById(orderId as string))!;
  },

  async listOrders(filters?: {
    channel?: "online" | "pos";
    status?: string;
    customerId?: string;
    search?: string;
  }): Promise<Order[]> {
    let q = getSupabaseAdmin()
      .from("orders")
      .select("*, items:order_items(*), payment:payments(*), invoice:invoices(*)")
      .order("created_at", { ascending: false });
    if (filters?.channel) q = q.eq("channel", filters.channel);
    if (filters?.customerId) q = q.eq("customer_id", filters.customerId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    let list = (data || []).map((o: Order & { payment?: Payment[] | Payment | null; invoice?: { length?: number }[] | Order["invoice"] }) => ({
      ...o,
      payment: Array.isArray(o.payment) ? o.payment[0] || null : o.payment || null,
      invoice: Array.isArray(o.invoice) ? (o.invoice[0] as Order["invoice"]) || null : o.invoice || null,
    })) as Order[];
    if (filters?.status && filters.status !== "all") {
      list = list.filter((o) => o.order_status === filters.status || o.payment_status === filters.status);
    }
    if (filters?.search) {
      const s = filters.search.trim().toLowerCase();
      list = list.filter(
        (o) =>
          o.order_number.toLowerCase().includes(s) ||
          o.customer_name.toLowerCase().includes(s) ||
          (o.customer_phone && o.customer_phone.toLowerCase().includes(s))
      );
    }
    return list;
  },

  async getOrderById(id: string): Promise<Order | null> {
    const { data } = await getSupabaseAdmin()
      .from("orders")
      .select("*, items:order_items(*), payment:payments(*), invoice:invoices(*)")
      .eq("id", id)
      .maybeSingle();
    if (!data) return null;
    return {
      ...data,
      payment: Array.isArray(data.payment) ? data.payment[0] || null : data.payment || null,
      invoice: Array.isArray(data.invoice) ? data.invoice[0] || null : data.invoice || null,
    } as Order;
  },

  async getOrderByNumber(orderNumber: string, phone?: string): Promise<Order | null> {
    const { data } = await getSupabaseAdmin()
      .from("orders")
      .select("*, items:order_items(*), payment:payments(*), invoice:invoices(*)")
      .ilike("order_number", orderNumber.trim())
      .maybeSingle();
    if (!data) return null;
    if (phone) {
      const cleaned = phone.replace(/\D/g, "").slice(-10);
      const oPhone = (data.customer_phone || "").replace(/\D/g, "").slice(-10);
      if (cleaned && oPhone && cleaned !== oPhone) return null;
    }
    return {
      ...data,
      payment: Array.isArray(data.payment) ? data.payment[0] || null : data.payment || null,
      invoice: Array.isArray(data.invoice) ? data.invoice[0] || null : data.invoice || null,
    } as Order;
  },

  async updateOrderAndPayment(
    id: string,
    params: {
      order_status?: OrderStatus;
      payment_action?: "approve" | "reject" | "reset_pending";
      payment_status?: Order["payment_status"];
      payment_method?: Order["payment_method"];
      transaction_ref?: string | null;
      rejection_reason?: string | null;
      customer_name?: string;
      customer_email?: string | null;
      customer_phone?: string | null;
      shipping_address?: string | null;
      shipping_city?: string | null;
      shipping_state?: string | null;
      shipping_pincode?: string | null;
      notes?: string | null;
      adminId?: string | null;
    }
  ): Promise<Order | null> {
    const sb = getSupabaseAdmin();
    const order = await this.getOrderById(id);
    if (!order) return null;
    const now = new Date().toISOString();
    const orderPatch: Partial<Order> = {};
    const paymentPatch: Partial<Payment> = {};

    if (params.payment_action === "approve") {
      paymentPatch.status = "approved";
      paymentPatch.verified_by = params.adminId || null;
      paymentPatch.verified_at = now;
      paymentPatch.rejection_reason = null;
      orderPatch.payment_status = "paid";
      if (order.order_status === "pending") orderPatch.order_status = "confirmed";
    } else if (params.payment_action === "reject") {
      paymentPatch.status = "rejected";
      paymentPatch.verified_by = params.adminId || null;
      paymentPatch.verified_at = now;
      paymentPatch.rejection_reason = params.rejection_reason || "Rejected by admin";
      orderPatch.payment_status = "rejected";
    } else if (params.payment_action === "reset_pending") {
      paymentPatch.status = order.payment_method === "upi_qr" ? "verification_pending" : "pending";
      paymentPatch.verified_by = null;
      paymentPatch.verified_at = null;
      paymentPatch.rejection_reason = null;
      orderPatch.payment_status = order.payment_method === "upi_qr" ? "verification_pending" : "pending";
    }

    if (params.payment_status !== undefined) {
      orderPatch.payment_status = params.payment_status;
      if (params.payment_status === "paid") {
        paymentPatch.status = "approved";
        paymentPatch.verified_by = params.adminId || null;
        paymentPatch.verified_at = now;
        paymentPatch.rejection_reason = null;
      } else if (params.payment_status === "rejected" || params.payment_status === "failed") {
        paymentPatch.status = "rejected";
        paymentPatch.verified_by = params.adminId || null;
        paymentPatch.verified_at = now;
      } else if (params.payment_status === "refunded" || params.payment_status === "partially_refunded") {
        paymentPatch.status = "refunded";
      } else if (params.payment_status === "verification_pending") {
        paymentPatch.status = "verification_pending";
        paymentPatch.rejection_reason = null;
      } else if (params.payment_status === "pending") {
        paymentPatch.status = "pending";
        paymentPatch.rejection_reason = null;
      }
    }

    if (params.payment_method !== undefined) {
      orderPatch.payment_method = params.payment_method;
      paymentPatch.method = params.payment_method;
    }
    if (params.transaction_ref !== undefined) {
      paymentPatch.transaction_ref = params.transaction_ref || null;
    }
    if (params.rejection_reason !== undefined && params.payment_action !== "approve") {
      paymentPatch.rejection_reason = params.rejection_reason || null;
    }

    if (params.order_status) {
      orderPatch.order_status = params.order_status;
      if (params.order_status === "cancelled" && order.order_status !== "cancelled" && order.order_status !== "returned") {
        for (const item of order.items || []) {
          if (!item.product_id) continue;
          await sb.rpc("adjust_stock_atomic", {
            p_product_id: item.product_id,
            p_variant_id: item.variant_id || null,
            p_delta: item.quantity,
            p_movement_type: "cancellation",
            p_reason: `Restocked after cancellation (${order.order_number})`,
            p_reference_type: "order",
            p_reference_id: order.order_number,
            p_admin_id: params.adminId || null,
          });
        }
      }
      if (params.order_status === "delivered" && order.payment_method === "cod" && !params.payment_status) {
        orderPatch.payment_status = "paid";
        paymentPatch.status = "approved";
        paymentPatch.verified_at = now;
      }
    }

    if (params.customer_name !== undefined) orderPatch.customer_name = params.customer_name;
    if (params.customer_email !== undefined) orderPatch.customer_email = params.customer_email || null;
    if (params.customer_phone !== undefined) orderPatch.customer_phone = params.customer_phone || null;
    if (params.shipping_address !== undefined) orderPatch.shipping_address = params.shipping_address || null;
    if (params.shipping_city !== undefined) orderPatch.shipping_city = params.shipping_city || null;
    if (params.shipping_state !== undefined) orderPatch.shipping_state = params.shipping_state || null;
    if (params.shipping_pincode !== undefined) orderPatch.shipping_pincode = params.shipping_pincode || null;
    if (params.notes !== undefined) orderPatch.notes = params.notes || null;

    if (Object.keys(paymentPatch).length) {
      if (order.payment) {
        await sb.from("payments").update(paymentPatch).eq("order_id", id);
      } else {
        await sb.from("payments").insert({
          order_id: id,
          method: orderPatch.payment_method || order.payment_method,
          amount_paise: order.total_paise,
          status: paymentPatch.status || "pending",
          transaction_ref: paymentPatch.transaction_ref || null,
          rejection_reason: paymentPatch.rejection_reason || null,
          verified_by: paymentPatch.verified_by || null,
          verified_at: paymentPatch.verified_at || null,
        });
      }
    }
    if (Object.keys(orderPatch).length) {
      await sb.from("orders").update(orderPatch).eq("id", id);
    }
    return this.getOrderById(id);
  },

  async deleteOrder(
    id: string,
    opts?: { restockItems?: boolean; adminId?: string | null }
  ): Promise<{ deleted: boolean; orderNumber?: string }> {
    const sb = getSupabaseAdmin();
    const order = await this.getOrderById(id);
    if (!order) return { deleted: false };

    // Restock items if requested and order wasn't already cancelled or returned
    if (opts?.restockItems && order.order_status !== "cancelled" && order.order_status !== "returned") {
      for (const item of order.items || []) {
        if (!item.product_id) continue;
        try {
          await sb.rpc("adjust_stock_atomic", {
            p_product_id: item.product_id,
            p_variant_id: item.variant_id || null,
            p_delta: item.quantity,
            p_movement_type: "cancellation",
            p_reason: `Restocked after order deletion (${order.order_number})`,
            p_reference_type: "order_delete",
            p_reference_id: order.order_number,
            p_admin_id: opts.adminId || null,
          });
        } catch (err) {
          console.error("Restock warning on deleteOrder:", err);
        }
      }
    }

    // Remove dependent returns (ON DELETE RESTRICT) before deleting order (items/payments/invoices cascade)
    await sb.from("returns").delete().eq("order_id", id);
    const { error } = await sb.from("orders").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return { deleted: true, orderNumber: order.order_number };
  },

  async listReturns(): Promise<ReturnRecord[]> {
    const { data, error } = await getSupabaseAdmin()
      .from("returns")
      .select("*, order:orders(order_number), items:return_items(*)")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((r: ReturnRecord & { order?: { order_number?: string } }) => ({
      ...r,
      order_number: r.order?.order_number || "-",
    }));
  },

  async createReturn(input: {
    order_id: string;
    reason: string;
    refund_method: ReturnRecord["refund_method"];
    restock_items: boolean;
    items: {
      order_item_id?: string | null;
      product_id?: string | null;
      variant_id?: string | null;
      product_name: string;
      quantity: number;
      refund_paise: number;
    }[];
    adminId?: string | null;
  }): Promise<ReturnRecord> {
    const sb = getSupabaseAdmin();
    const order = await this.getOrderById(input.order_id);
    if (!order) throw new Error("Order not found");
    const returnNumber = generateCode("RET");
    const totalRefund = input.items.reduce((acc, i) => acc + i.refund_paise, 0);

    const { data: created, error } = await sb
      .from("returns")
      .insert({
        return_number: returnNumber,
        order_id: order.id,
        reason: input.reason,
        refund_amount_paise: totalRefund,
        refund_method: input.refund_method,
        status: "processed",
        restock_items: input.restock_items,
        processed_by: input.adminId || null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    await sb.from("return_items").insert(
      input.items.map((i) => ({
        return_id: created.id,
        order_item_id: i.order_item_id || null,
        product_id: i.product_id || null,
        variant_id: i.variant_id || null,
        product_name: i.product_name,
        quantity: i.quantity,
        refund_paise: i.refund_paise,
      }))
    );

    if (input.restock_items) {
      for (const item of input.items) {
        if (!item.product_id) continue;
        await sb.rpc("adjust_stock_atomic", {
          p_product_id: item.product_id,
          p_variant_id: item.variant_id || null,
          p_delta: item.quantity,
          p_movement_type: "return",
          p_reason: `Returned from ${order.order_number}: ${input.reason}`,
          p_reference_type: "return",
          p_reference_id: returnNumber,
          p_admin_id: input.adminId || null,
        });
      }
    }

    await sb
      .from("orders")
      .update({
        order_status: "returned",
        payment_status: totalRefund >= order.total_paise ? "refunded" : "partially_refunded",
      })
      .eq("id", order.id);

    return { ...created, order_number: order.order_number } as ReturnRecord;
  },

  async getStoreSettings(): Promise<StoreSettings> {
    const { data } = await getSupabaseAdmin()
      .from("store_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    return (data as StoreSettings) || DEFAULT_STORE_SETTINGS;
  },
  async updateStoreSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
    const { data, error } = await getSupabaseAdmin()
      .from("store_settings")
      .upsert({ ...DEFAULT_STORE_SETTINGS, ...patch, id: 1 })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as StoreSettings;
  },

  async getWebsiteContent(): Promise<WebsiteContentMap> {
    const { data } = await getSupabaseAdmin().from("website_content").select("key, content");
    const map: WebsiteContentMap = JSON.parse(JSON.stringify(DEFAULT_WEBSITE_CONTENT));
    for (const row of data || []) {
      const k = row.key as keyof WebsiteContentMap;
      if (k in map && row.content) {
        map[k] = row.content as never;
      }
    }
    return map;
  },
  async updateWebsiteContentSection<K extends keyof WebsiteContentMap>(
    key: K,
    content: WebsiteContentMap[K]
  ): Promise<WebsiteContentMap> {
    await getSupabaseAdmin()
      .from("website_content")
      .upsert({ key, content, updated_at: new Date().toISOString() });
    return this.getWebsiteContent();
  },
};
