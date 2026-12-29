import crypto from "crypto";
import fs from "fs";
import path from "path";
import type {
  AdminProfile,
  AuditLog,
  Category,
  Customer,
  InventoryMovement,
  Invoice,
  Order,
  OrderItem,
  OrderStatus,
  Payment,
  Product,
  ProductImage,
  ProductVariant,
  Purchase,
  PurchaseItem,
  ReturnItem,
  ReturnRecord,
  StoreSettings,
  Supplier,
  WebsiteContentMap,
  WishlistItem,
} from "../types";
import { hashPassword } from "../security";
import { extractInclusiveGstPaise, getDiscountedPricePaise } from "../money";
import { generateCode, slugify } from "../utils";
import {
  buildInitialCategories,
  DEFAULT_STORE_SETTINGS,
  DEFAULT_WEBSITE_CONTENT,
  SEED_PRODUCTS,
  SEED_SUPPLIERS,
} from "./defaults";

interface LoginAttemptRecord {
  key: string;
  attempts: number;
  window_start: string;
  locked_until: string | null;
}

export interface LocalDatabaseState {
  admin_profiles: AdminProfile[];
  customers: Customer[];
  categories: Category[];
  products: Omit<Product, "category" | "images" | "variants">[];
  product_images: ProductImage[];
  product_variants: ProductVariant[];
  suppliers: Supplier[];
  purchases: Purchase[];
  purchase_items: PurchaseItem[];
  orders: Order[];
  order_items: OrderItem[];
  payments: Payment[];
  invoices: Invoice[];
  returns: ReturnRecord[];
  return_items: ReturnItem[];
  inventory_movements: InventoryMovement[];
  store_settings: StoreSettings;
  website_content: WebsiteContentMap;
  audit_logs: AuditLog[];
  wishlist_items: WishlistItem[];
  login_attempts: LoginAttemptRecord[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "nila-store.json");

function createInitialState(): LocalDatabaseState {
  const now = new Date().toISOString();
  const initialAdminPassword = process.env.INITIAL_ADMIN_PASSWORD || "1234";
  const initialAdminUsername = process.env.INITIAL_ADMIN_USERNAME || "ADMIN";

  const categories = buildInitialCategories();
  const products: LocalDatabaseState["products"] = [];
  const product_images: ProductImage[] = [];
  const product_variants: ProductVariant[] = [];
  const inventory_movements: InventoryMovement[] = [];

  for (const spec of SEED_PRODUCTS) {
    products.push({
      id: spec.id,
      category_id: spec.category_id,
      name: spec.name,
      slug: spec.slug,
      sku: spec.sku,
      barcode: spec.barcode,
      short_description: spec.short_description,
      description: spec.description,
      price_paise: spec.price_paise,
      purchase_price_paise: spec.purchase_price_paise,
      discount_type: spec.discount_type,
      discount_value: spec.discount_value,
      gst_percent: spec.gst_percent,
      stock_qty: spec.stock_qty,
      min_stock_qty: spec.min_stock_qty,
      unit: "pcs",
      is_featured: spec.is_featured,
      is_active: true,
      is_archived: false,
      tags: spec.tags,
      created_at: now,
      updated_at: now,
    });

    spec.images.forEach((url, idx) => {
      product_images.push({
        id: crypto.randomUUID(),
        product_id: spec.id,
        url,
        public_id: null,
        alt_text: spec.name,
        sort_order: idx,
        is_primary: idx === 0,
        created_at: now,
      });
    });

    if (spec.variants) {
      for (const v of spec.variants) {
        product_variants.push({
          id: crypto.randomUUID(),
          product_id: spec.id,
          name: v.name,
          sku: v.sku,
          barcode: null,
          price_paise: v.price_paise,
          stock_qty: v.stock_qty,
          attributes: v.attributes,
          is_active: true,
          created_at: now,
          updated_at: now,
        });
      }
    }

    inventory_movements.push({
      id: crypto.randomUUID(),
      product_id: spec.id,
      variant_id: null,
      movement_type: "stock_in",
      quantity_delta: spec.stock_qty,
      previous_qty: 0,
      new_qty: spec.stock_qty,
      reference_type: "seed",
      reference_id: "OPENING-STOCK",
      reason: "Opening store inventory",
      created_by: null,
      created_at: now,
    });
  }

  return {
    admin_profiles: [
      {
        id: "00000000-0000-4000-8000-000000000001",
        username: initialAdminUsername,
        password_hash: hashPassword(initialAdminPassword),
        full_name: "Store Administrator",
        email: "admin@nilafancystore.in",
        role: "super_admin",
        is_active: true,
        last_login_at: null,
        created_at: now,
        updated_at: now,
      },
    ],
    customers: [],
    categories,
    products,
    product_images,
    product_variants,
    suppliers: SEED_SUPPLIERS.map((s) => ({ ...s, created_at: now, updated_at: now })),
    purchases: [],
    purchase_items: [],
    orders: [], // Zero dummy orders — real database records only
    order_items: [],
    payments: [],
    invoices: [],
    returns: [],
    return_items: [],
    inventory_movements,
    store_settings: { ...DEFAULT_STORE_SETTINGS, updated_at: now },
    website_content: JSON.parse(JSON.stringify(DEFAULT_WEBSITE_CONTENT)),
    audit_logs: [
      {
        id: crypto.randomUUID(),
        actor_type: "system",
        actor_id: null,
        actor_name: "System",
        action: "STORE_INITIALIZED",
        entity_type: "store_settings",
        entity_id: "1",
        details: { message: "NILA FANCY STORE database initialized with opening catalog." },
        ip_address: null,
        created_at: now,
      },
    ],
    wishlist_items: [],
    login_attempts: [],
  };
}

let memoryState: LocalDatabaseState | null = null;
let fsDisabled = process.env.VERCEL === "1";

function readState(): LocalDatabaseState {
  if (fsDisabled) {
    if (!memoryState) memoryState = createInitialState();
    return memoryState;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const initial = createInitialState();
      writeState(initial);
      memoryState = initial;
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, "utf8");
    memoryState = JSON.parse(raw) as LocalDatabaseState;
    return memoryState;
  } catch {
    fsDisabled = true;
    if (!memoryState) memoryState = createInitialState();
    return memoryState;
  }
}

function writeState(state: LocalDatabaseState): void {
  memoryState = state;
  if (fsDisabled) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), "utf8");
    fs.renameSync(tmpFile, DB_FILE);
  } catch {
    fsDisabled = true;
  }
}

function hydrateProduct(
  state: LocalDatabaseState,
  p: LocalDatabaseState["products"][number]
): Product {
  return {
    ...p,
    category: state.categories.find((c) => c.id === p.category_id) || null,
    images: state.product_images
      .filter((i) => i.product_id === p.id)
      .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order),
    variants: state.product_variants.filter((v) => v.product_id === p.id),
  };
}

function hydrateOrder(state: LocalDatabaseState, o: Order): Order {
  return {
    ...o,
    items: state.order_items.filter((i) => i.order_id === o.id),
    payment: state.payments.find((p) => p.order_id === o.id) || null,
    invoice: state.invoices.find((inv) => inv.order_id === o.id) || null,
  };
}

export const localDb = {
  // ---------- Audit ----------
  async logAudit(entry: Omit<AuditLog, "id" | "created_at">) {
    const state = readState();
    const record: AuditLog = {
      ...entry,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    state.audit_logs.unshift(record);
    if (state.audit_logs.length > 1000) state.audit_logs.length = 1000;
    writeState(state);
    return record;
  },
  async getAuditLogs(limit = 100): Promise<AuditLog[]> {
    return readState().audit_logs.slice(0, limit);
  },
  async clearAuditLogs(): Promise<number> {
    const state = readState();
    const cleared = state.audit_logs.length;
    state.audit_logs = [];
    writeState(state);
    return cleared;
  },

  // ---------- Rate Limiting ----------
  async checkLoginRateLimit(key: string): Promise<{ allowed: boolean; retryAfterSec: number }> {
    const state = readState();
    const now = Date.now();
    const rec = state.login_attempts.find((r) => r.key === key);
    if (!rec) return { allowed: true, retryAfterSec: 0 };
    if (rec.locked_until && new Date(rec.locked_until).getTime() > now) {
      return {
        allowed: false,
        retryAfterSec: Math.ceil((new Date(rec.locked_until).getTime() - now) / 1000),
      };
    }
    if (now - new Date(rec.window_start).getTime() > 15 * 60 * 1000) {
      rec.attempts = 0;
      rec.window_start = new Date(now).toISOString();
      rec.locked_until = null;
      writeState(state);
    }
    return { allowed: true, retryAfterSec: 0 };
  },
  async recordLoginFailure(key: string): Promise<void> {
    const state = readState();
    const now = Date.now();
    let rec = state.login_attempts.find((r) => r.key === key);
    if (!rec || now - new Date(rec.window_start).getTime() > 15 * 60 * 1000) {
      state.login_attempts = state.login_attempts.filter((r) => r.key !== key);
      rec = { key, attempts: 1, window_start: new Date(now).toISOString(), locked_until: null };
      state.login_attempts.push(rec);
    } else {
      rec.attempts += 1;
      if (rec.attempts >= 5) {
        rec.locked_until = new Date(now + 15 * 60 * 1000).toISOString();
      }
    }
    writeState(state);
  },
  async clearLoginAttempts(key: string): Promise<void> {
    const state = readState();
    state.login_attempts = state.login_attempts.filter((r) => r.key !== key);
    writeState(state);
  },

  // ---------- Admin ----------
  async findAdminByUsername(username: string): Promise<AdminProfile | null> {
    const u = username.trim().toLowerCase();
    return readState().admin_profiles.find((a) => a.username.toLowerCase() === u) || null;
  },
  async findAdminById(id: string): Promise<AdminProfile | null> {
    return readState().admin_profiles.find((a) => a.id === id) || null;
  },
  async listAdmins(): Promise<Omit<AdminProfile, "password_hash">[]> {
    return readState().admin_profiles.map(({ password_hash: _, ...rest }) => {
      void _;
      return rest;
    });
  },
  async updateAdmin(
    id: string,
    patch: Partial<Pick<AdminProfile, "username" | "password_hash" | "full_name" | "email" | "last_login_at" | "role" | "is_active">>
  ): Promise<AdminProfile | null> {
    const state = readState();
    const admin = state.admin_profiles.find((a) => a.id === id);
    if (!admin) return null;
    if (patch.username && patch.username.toLowerCase() !== admin.username.toLowerCase()) {
      const exists = state.admin_profiles.some(
        (a) => a.id !== id && a.username.toLowerCase() === patch.username!.toLowerCase()
      );
      if (exists) throw new Error("Username already in use");
    }
    Object.assign(admin, patch, { updated_at: new Date().toISOString() });
    writeState(state);
    return admin;
  },
  async createAdmin(data: Omit<AdminProfile, "id" | "created_at" | "updated_at" | "last_login_at">): Promise<AdminProfile> {
    const state = readState();
    if (state.admin_profiles.some((a) => a.username.toLowerCase() === data.username.toLowerCase())) {
      throw new Error("Username already exists");
    }
    const now = new Date().toISOString();
    const admin: AdminProfile = {
      ...data,
      id: crypto.randomUUID(),
      last_login_at: null,
      created_at: now,
      updated_at: now,
    };
    state.admin_profiles.push(admin);
    writeState(state);
    return admin;
  },
  async deleteAdmin(id: string): Promise<boolean> {
    const state = readState();
    const idx = state.admin_profiles.findIndex((a) => a.id === id);
    if (idx === -1) return false;
    state.admin_profiles.splice(idx, 1);
    writeState(state);
    return true;
  },

  // ---------- Customers ----------
  async findCustomerByEmail(email: string): Promise<Customer | null> {
    const e = email.trim().toLowerCase();
    return readState().customers.find((c) => c.email?.toLowerCase() === e) || null;
  },
  async findCustomerById(id: string): Promise<Customer | null> {
    return readState().customers.find((c) => c.id === id) || null;
  },
  async listCustomers(): Promise<Customer[]> {
    return readState().customers.map(({ password_hash: _, ...rest }) => {
      void _;
      return rest;
    });
  },
  async createCustomer(data: {
    name: string;
    email: string | null;
    phone: string | null;
    password_hash?: string | null;
    address_line1?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
  }): Promise<Customer> {
    const state = readState();
    if (data.email && state.customers.some((c) => c.email?.toLowerCase() === data.email!.toLowerCase())) {
      throw new Error("An account with this email already exists.");
    }
    const now = new Date().toISOString();
    const customer: Customer = {
      id: crypto.randomUUID(),
      name: data.name,
      email: data.email ? data.email.trim().toLowerCase() : null,
      phone: data.phone,
      password_hash: data.password_hash ?? null,
      address_line1: data.address_line1 ?? null,
      address_line2: null,
      city: data.city ?? null,
      state: data.state ?? null,
      pincode: data.pincode ?? null,
      notes: null,
      is_active: true,
      created_at: now,
      updated_at: now,
    };
    state.customers.unshift(customer);
    writeState(state);
    return customer;
  },
  async updateCustomer(id: string, patch: Partial<Customer>): Promise<Customer | null> {
    const state = readState();
    const c = state.customers.find((item) => item.id === id);
    if (!c) return null;
    Object.assign(c, patch, { updated_at: new Date().toISOString() });
    writeState(state);
    return c;
  },

  // ---------- Wishlist ----------
  async getWishlistProductIds(customerId: string): Promise<string[]> {
    return readState()
      .wishlist_items.filter((w) => w.customer_id === customerId)
      .map((w) => w.product_id);
  },
  async toggleWishlist(customerId: string, productId: string): Promise<{ saved: boolean }> {
    const state = readState();
    const idx = state.wishlist_items.findIndex(
      (w) => w.customer_id === customerId && w.product_id === productId
    );
    if (idx >= 0) {
      state.wishlist_items.splice(idx, 1);
      writeState(state);
      return { saved: false };
    }
    state.wishlist_items.push({
      id: crypto.randomUUID(),
      customer_id: customerId,
      product_id: productId,
      created_at: new Date().toISOString(),
    });
    writeState(state);
    return { saved: true };
  },

  // ---------- Categories ----------
  async listCategories(onlyActive = false): Promise<Category[]> {
    return readState()
      .categories.filter((c) => !onlyActive || c.is_active)
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  },
  async getCategoryBySlug(slug: string): Promise<Category | null> {
    return readState().categories.find((c) => c.slug === slug) || null;
  },
  async createCategory(data: Omit<Category, "id" | "created_at" | "updated_at">): Promise<Category> {
    const state = readState();
    const slug = data.slug || slugify(data.name);
    if (state.categories.some((c) => c.slug === slug)) throw new Error("Category slug already exists");
    const now = new Date().toISOString();
    const cat: Category = { ...data, slug, id: crypto.randomUUID(), created_at: now, updated_at: now };
    state.categories.push(cat);
    writeState(state);
    return cat;
  },
  async updateCategory(id: string, patch: Partial<Category>): Promise<Category | null> {
    const state = readState();
    const cat = state.categories.find((c) => c.id === id);
    if (!cat) return null;
    Object.assign(cat, patch, { updated_at: new Date().toISOString() });
    writeState(state);
    return cat;
  },
  async deleteCategory(id: string): Promise<boolean> {
    const state = readState();
    const idx = state.categories.findIndex((c) => c.id === id);
    if (idx < 0) return false;
    state.categories.splice(idx, 1);
    for (const p of state.products) {
      if (p.category_id === id) p.category_id = null;
    }
    writeState(state);
    return true;
  },

  // ---------- Products ----------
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
    const state = readState();
    let list = state.products.slice();
    if (!filters?.includeArchived) list = list.filter((p) => !p.is_archived);
    if (filters?.onlyActive) list = list.filter((p) => p.is_active);
    if (filters?.featured) list = list.filter((p) => p.is_featured);
    if (filters?.categoryId) list = list.filter((p) => p.category_id === filters.categoryId);
    if (filters?.categorySlug && filters.categorySlug !== "all") {
      const cat = state.categories.find((c) => c.slug === filters.categorySlug);
      list = cat ? list.filter((p) => p.category_id === cat.id) : [];
    }
    if (filters?.lowStock) list = list.filter((p) => p.stock_qty <= p.min_stock_qty);
    if (filters?.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.barcode && p.barcode.toLowerCase().includes(q)) ||
          (p.short_description && p.short_description.toLowerCase().includes(q)) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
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

    return list.map((p) => hydrateProduct(state, p));
  },

  async getProductById(id: string): Promise<Product | null> {
    const state = readState();
    const p = state.products.find((item) => item.id === id);
    return p ? hydrateProduct(state, p) : null;
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const state = readState();
    const p = state.products.find((item) => item.slug === slug && !item.is_archived);
    return p ? hydrateProduct(state, p) : null;
  },

  async findProductByBarcodeOrSku(code: string): Promise<Product | null> {
    const q = code.trim().toLowerCase();
    const state = readState();
    const p = state.products.find(
      (item) =>
        !item.is_archived &&
        ((item.barcode && item.barcode.toLowerCase() === q) || item.sku.toLowerCase() === q)
    );
    return p ? hydrateProduct(state, p) : null;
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
    const state = readState();
    if (state.products.some((p) => p.sku.toLowerCase() === input.sku.toLowerCase())) {
      throw new Error(`SKU "${input.sku}" already exists.`);
    }
    if (input.barcode && state.products.some((p) => p.barcode === input.barcode)) {
      throw new Error(`Barcode "${input.barcode}" already exists.`);
    }
    let slug = input.slug ? slugify(input.slug) : slugify(input.name);
    if (state.products.some((p) => p.slug === slug)) {
      slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    }
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const productRow: LocalDatabaseState["products"][number] = {
      id,
      category_id: input.category_id || null,
      name: input.name,
      slug,
      sku: input.sku,
      barcode: input.barcode || null,
      short_description: input.short_description || null,
      description: input.description || null,
      price_paise: input.price_paise,
      purchase_price_paise: input.purchase_price_paise,
      discount_type: input.discount_type,
      discount_value: input.discount_value,
      gst_percent: input.gst_percent,
      stock_qty: input.stock_qty,
      min_stock_qty: input.min_stock_qty,
      unit: input.unit || "pcs",
      is_featured: input.is_featured,
      is_active: input.is_active,
      is_archived: false,
      tags: input.tags || [],
      created_at: now,
      updated_at: now,
    };
    state.products.unshift(productRow);

    if (input.images?.length) {
      input.images.forEach((img, idx) => {
        state.product_images.push({
          id: crypto.randomUUID(),
          product_id: id,
          url: img.url,
          public_id: img.public_id ?? null,
          alt_text: img.alt_text ?? input.name,
          sort_order: idx,
          is_primary: img.is_primary ?? idx === 0,
          created_at: now,
        });
      });
    }

    if (input.variants?.length) {
      for (const v of input.variants) {
        state.product_variants.push({
          id: crypto.randomUUID(),
          product_id: id,
          name: v.name,
          sku: v.sku || null,
          barcode: v.barcode || null,
          price_paise: v.price_paise ?? null,
          stock_qty: v.stock_qty,
          attributes: v.attributes || {},
          is_active: v.is_active ?? true,
          created_at: now,
          updated_at: now,
        });
      }
    }

    if (input.stock_qty > 0) {
      state.inventory_movements.unshift({
        id: crypto.randomUUID(),
        product_id: id,
        variant_id: null,
        movement_type: "stock_in",
        quantity_delta: input.stock_qty,
        previous_qty: 0,
        new_qty: input.stock_qty,
        reference_type: "product_create",
        reference_id: input.sku,
        reason: "Initial stock on product creation",
        created_by: input.adminId || null,
        created_at: now,
      });
    }

    writeState(state);
    return hydrateProduct(state, productRow);
  },

  async updateProduct(
    id: string,
    patch: Partial<Omit<Product, "id" | "created_at" | "category" | "images" | "variants">> & {
      images?: { url: string; public_id?: string | null; alt_text?: string | null; is_primary?: boolean }[];
      variants?: { id?: string; name: string; sku?: string | null; barcode?: string | null; price_paise?: number | null; stock_qty: number; attributes: Record<string, string>; is_active: boolean }[];
    }
  ): Promise<Product | null> {
    const state = readState();
    const p = state.products.find((item) => item.id === id);
    if (!p) return null;

    if (patch.sku && patch.sku.toLowerCase() !== p.sku.toLowerCase()) {
      if (state.products.some((x) => x.id !== id && x.sku.toLowerCase() === patch.sku!.toLowerCase())) {
        throw new Error(`SKU "${patch.sku}" already exists.`);
      }
    }
    if (patch.barcode && patch.barcode !== p.barcode) {
      if (state.products.some((x) => x.id !== id && x.barcode === patch.barcode)) {
        throw new Error(`Barcode "${patch.barcode}" already exists.`);
      }
    }

    const { images, variants, ...scalar } = patch;
    Object.assign(p, scalar, { updated_at: new Date().toISOString() });

    if (images !== undefined) {
      state.product_images = state.product_images.filter((i) => i.product_id !== id);
      const hasPrimary = images.some((i) => i.is_primary);
      images.forEach((img, idx) => {
        state.product_images.push({
          id: crypto.randomUUID(),
          product_id: id,
          url: img.url,
          public_id: img.public_id ?? null,
          alt_text: img.alt_text ?? p.name,
          sort_order: idx,
          is_primary: hasPrimary ? Boolean(img.is_primary) : idx === 0,
          created_at: new Date().toISOString(),
        });
      });
    }

    if (variants !== undefined) {
      state.product_variants = state.product_variants.filter((v) => v.product_id !== id);
      const now = new Date().toISOString();
      for (const v of variants) {
        state.product_variants.push({
          id: v.id || crypto.randomUUID(),
          product_id: id,
          name: v.name,
          sku: v.sku || null,
          barcode: v.barcode || null,
          price_paise: v.price_paise ?? null,
          stock_qty: v.stock_qty,
          attributes: v.attributes || {},
          is_active: v.is_active ?? true,
          created_at: now,
          updated_at: now,
        });
      }
    }

    writeState(state);
    return hydrateProduct(state, p);
  },

  async archiveProduct(id: string): Promise<boolean> {
    const state = readState();
    const p = state.products.find((item) => item.id === id);
    if (!p) return false;
    p.is_archived = true;
    p.is_active = false;
    p.updated_at = new Date().toISOString();
    writeState(state);
    return true;
  },

  // ---------- Inventory & Movements ----------
  async adjustStock(params: {
    product_id: string;
    variant_id?: string | null;
    movement_type: "stock_in" | "stock_out" | "adjustment";
    quantity: number;
    reason: string;
    adminId?: string | null;
  }): Promise<Product> {
    const state = readState();
    const p = state.products.find((item) => item.id === params.product_id);
    if (!p) throw new Error("Product not found");

    const prev = p.stock_qty;
    let delta = 0;
    if (params.movement_type === "stock_in") delta = params.quantity;
    else if (params.movement_type === "stock_out") delta = -params.quantity;
    else delta = params.quantity - prev; // adjustment sets absolute stock

    const next = prev + delta;
    if (next < 0) {
      throw new Error(`Insufficient stock for ${p.name}. Available: ${prev}`);
    }
    p.stock_qty = next;
    p.updated_at = new Date().toISOString();

    if (params.variant_id) {
      const v = state.product_variants.find((x) => x.id === params.variant_id && x.product_id === p.id);
      if (v) {
        v.stock_qty = Math.max(0, v.stock_qty + delta);
        v.updated_at = new Date().toISOString();
      }
    }

    state.inventory_movements.unshift({
      id: crypto.randomUUID(),
      product_id: p.id,
      variant_id: params.variant_id ?? null,
      movement_type: params.movement_type,
      quantity_delta: delta,
      previous_qty: prev,
      new_qty: next,
      reference_type: "manual",
      reference_id: null,
      reason: params.reason,
      created_by: params.adminId ?? null,
      created_at: new Date().toISOString(),
    });
    writeState(state);
    return hydrateProduct(state, p);
  },

  async listInventoryMovements(limit = 200): Promise<InventoryMovement[]> {
    const state = readState();
    return state.inventory_movements.slice(0, limit).map((m) => {
      const p = state.products.find((x) => x.id === m.product_id);
      return { ...m, product_name: p?.name || "Deleted product", sku: p?.sku || "-" };
    });
  },

  // ---------- Suppliers & Purchases ----------
  async listSuppliers(): Promise<Supplier[]> {
    return readState().suppliers.slice().sort((a, b) => a.name.localeCompare(b.name));
  },
  async createSupplier(data: Omit<Supplier, "id" | "created_at" | "updated_at">): Promise<Supplier> {
    const state = readState();
    const now = new Date().toISOString();
    const s: Supplier = { ...data, id: crypto.randomUUID(), created_at: now, updated_at: now };
    state.suppliers.push(s);
    writeState(state);
    return s;
  },
  async updateSupplier(id: string, patch: Partial<Supplier>): Promise<Supplier | null> {
    const state = readState();
    const s = state.suppliers.find((x) => x.id === id);
    if (!s) return null;
    Object.assign(s, patch, { updated_at: new Date().toISOString() });
    writeState(state);
    return s;
  },
  async listPurchases(): Promise<Purchase[]> {
    const state = readState();
    return state.purchases
      .slice()
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((pu) => ({
        ...pu,
        supplier_name: state.suppliers.find((s) => s.id === pu.supplier_id)?.name || "Direct",
        items: state.purchase_items
          .filter((i) => i.purchase_id === pu.id)
          .map((i) => ({ ...i, product_name: state.products.find((p) => p.id === i.product_id)?.name || "Product" })),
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
    const state = readState();
    const now = new Date().toISOString();
    const purchaseId = crypto.randomUUID();
    const purchaseNumber = generateCode("PUR");
    let subtotal = 0;
    let gstTotal = 0;

    const createdItems: PurchaseItem[] = [];
    for (const item of input.items) {
      const p = state.products.find((x) => x.id === item.product_id);
      if (!p) throw new Error("One or more products in purchase not found.");
      const lineSub = item.unit_cost_paise * item.quantity;
      const lineGst = Math.round((lineSub * item.gst_percent) / 100);
      subtotal += lineSub;
      gstTotal += lineGst;

      const prev = p.stock_qty;
      p.stock_qty = prev + item.quantity;
      p.purchase_price_paise = item.unit_cost_paise;
      p.updated_at = now;

      createdItems.push({
        id: crypto.randomUUID(),
        purchase_id: purchaseId,
        product_id: item.product_id,
        variant_id: item.variant_id ?? null,
        product_name: p.name,
        quantity: item.quantity,
        unit_cost_paise: item.unit_cost_paise,
        gst_percent: item.gst_percent,
        total_paise: lineSub + lineGst,
      });

      state.inventory_movements.unshift({
        id: crypto.randomUUID(),
        product_id: p.id,
        variant_id: item.variant_id ?? null,
        movement_type: "purchase",
        quantity_delta: item.quantity,
        previous_qty: prev,
        new_qty: p.stock_qty,
        reference_type: "purchase",
        reference_id: purchaseNumber,
        reason: `Stock purchased (${purchaseNumber})`,
        created_by: input.adminId ?? null,
        created_at: now,
      });
    }

    const purchase: Purchase = {
      id: purchaseId,
      purchase_number: purchaseNumber,
      supplier_id: input.supplier_id ?? null,
      invoice_ref: input.invoice_ref ?? null,
      purchase_date: input.purchase_date || now.slice(0, 10),
      subtotal_paise: subtotal,
      gst_paise: gstTotal,
      total_paise: subtotal + gstTotal,
      payment_status: input.payment_status,
      notes: input.notes ?? null,
      created_by: input.adminId ?? null,
      created_at: now,
    };

    state.purchases.unshift(purchase);
    state.purchase_items.push(...createdItems);
    writeState(state);
    return { ...purchase, items: createdItems };
  },

  // ---------- Orders (Online & POS) ----------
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
    const state = readState();
    const settings = state.store_settings;
    const now = new Date().toISOString();

    // Validate stock first (atomic check)
    let subtotal = 0;
    let totalGst = 0;
    const resolvedItems: OrderItem[] = [];
    const orderId = crypto.randomUUID();
    const orderNumber = generateCode(params.channel === "pos" ? "POS" : "NFS");
    const invoiceNumber = generateCode("INV");

    for (const reqItem of params.items) {
      const p = state.products.find((x) => x.id === reqItem.product_id && !x.is_archived);
      if (!p) throw new Error("Product not found or unavailable.");
      if (p.stock_qty < reqItem.quantity) {
        throw new Error(`Insufficient stock for "${p.name}". Only ${p.stock_qty} available.`);
      }
      let variant: ProductVariant | undefined;
      if (reqItem.variant_id) {
        variant = state.product_variants.find((v) => v.id === reqItem.variant_id && v.product_id === p.id);
        if (!variant) throw new Error(`Selected variant for "${p.name}" not found.`);
        if (variant.stock_qty < reqItem.quantity) {
          throw new Error(`Insufficient variant stock for "${p.name} - ${variant.name}".`);
        }
      }

      const basePrice = variant?.price_paise ?? p.price_paise;
      const sellingUnit = getDiscountedPricePaise(basePrice, p.discount_type, p.discount_value);
      const unitDiscount = Math.max(0, basePrice - sellingUnit);
      const lineTotal = sellingUnit * reqItem.quantity;
      const gstPercent =
        params.override_gst_percent !== null && params.override_gst_percent !== undefined
          ? params.override_gst_percent
          : p.gst_percent;
      const lineGst = extractInclusiveGstPaise(lineTotal, gstPercent);

      subtotal += lineTotal;
      totalGst += lineGst;

      resolvedItems.push({
        id: crypto.randomUUID(),
        order_id: orderId,
        product_id: p.id,
        variant_id: variant?.id ?? null,
        product_name: p.name,
        sku: variant?.sku || p.sku,
        variant_name: variant?.name ?? null,
        quantity: reqItem.quantity,
        unit_price_paise: sellingUnit,
        unit_cost_paise: p.purchase_price_paise,
        discount_paise: unitDiscount * reqItem.quantity,
        gst_percent: gstPercent,
        gst_paise: lineGst,
        total_paise: lineTotal,
      });
    }

    const extraDiscount = Math.min(subtotal, Math.max(0, params.discount_paise || 0));
    const afterDiscount = Math.max(0, subtotal - extraDiscount);

    if (params.channel === "online" && afterDiscount < settings.min_order_paise) {
      throw new Error(
        `Minimum order value is ₹${(settings.min_order_paise / 100).toFixed(0)}.`
      );
    }

    const deliveryCharge =
      params.channel === "pos" || params.payment_method === "pay_at_store"
        ? 0
        : afterDiscount >= settings.free_delivery_threshold_paise
          ? 0
          : settings.delivery_charge_paise;

    // Proportionally adjust GST if extra POS discount applied
    const adjustedGst =
      extraDiscount > 0 && subtotal > 0
        ? Math.round((totalGst * afterDiscount) / subtotal)
        : totalGst;

    const grandTotal = afterDiscount + deliveryCharge;

    // Never auto-confirm manual UPI QR online screenshot payments!
    let orderStatus: OrderStatus = "pending";
    let paymentStatus: Order["payment_status"] = "pending";
    let payRecordStatus: Payment["status"] = "pending";

    if (params.channel === "pos") {
      orderStatus = "delivered";
      paymentStatus = "paid";
      payRecordStatus = "approved";
    } else if (params.payment_method === "upi_qr") {
      orderStatus = "pending";
      paymentStatus = "verification_pending";
      payRecordStatus = "verification_pending";
    }

    let balancePaise: number | null = null;
    if (params.channel === "pos" && params.payment_method === "cash" && params.cash_received_paise != null) {
      balancePaise = Math.max(0, params.cash_received_paise - grandTotal);
    }

    // Deduct stock and insert inventory movements
    for (const item of resolvedItems) {
      const p = state.products.find((x) => x.id === item.product_id)!;
      const prev = p.stock_qty;
      p.stock_qty = prev - item.quantity;
      p.updated_at = now;
      if (item.variant_id) {
        const v = state.product_variants.find((vx) => vx.id === item.variant_id);
        if (v) {
          v.stock_qty = Math.max(0, v.stock_qty - item.quantity);
          v.updated_at = now;
        }
      }
      state.inventory_movements.unshift({
        id: crypto.randomUUID(),
        product_id: p.id,
        variant_id: item.variant_id,
        movement_type: "sale",
        quantity_delta: -item.quantity,
        previous_qty: prev,
        new_qty: p.stock_qty,
        reference_type: "order",
        reference_id: orderNumber,
        reason: `Sold via ${params.channel.toUpperCase()} (${orderNumber})`,
        created_by: params.adminId ?? null,
        created_at: now,
      });
    }

    const order: Order = {
      id: orderId,
      order_number: orderNumber,
      channel: params.channel,
      customer_id: params.customer_id ?? null,
      customer_name: params.customer_name,
      customer_email: params.customer_email || null,
      customer_phone: params.customer_phone || null,
      shipping_address: params.shipping_address || null,
      shipping_city: params.shipping_city || null,
      shipping_state: params.shipping_state || null,
      shipping_pincode: params.shipping_pincode || null,
      subtotal_paise: subtotal,
      discount_paise: extraDiscount,
      gst_paise: adjustedGst,
      delivery_charge_paise: deliveryCharge,
      total_paise: grandTotal,
      order_status: orderStatus,
      payment_method: params.payment_method,
      payment_status: paymentStatus,
      notes: params.notes || null,
      cash_received_paise: params.cash_received_paise ?? null,
      balance_paise: balancePaise,
      created_by_admin: params.adminId ?? null,
      created_at: now,
      updated_at: now,
    };

    const payment: Payment = {
      id: crypto.randomUUID(),
      order_id: orderId,
      method: params.payment_method,
      amount_paise: grandTotal,
      cash_amount_paise:
        params.payment_method === "split"
          ? params.cash_amount_paise ?? 0
          : params.payment_method === "cash"
            ? grandTotal
            : null,
      upi_amount_paise:
        params.payment_method === "split"
          ? params.upi_amount_paise ?? 0
          : params.payment_method === "upi" || params.payment_method === "upi_qr"
            ? grandTotal
            : null,
      status: payRecordStatus,
      transaction_ref: params.transaction_ref || null,
      screenshot_url: params.screenshot_url || null,
      screenshot_public_id: params.screenshot_public_id || null,
      rejection_reason: null,
      verified_by: params.channel === "pos" ? params.adminId ?? null : null,
      verified_at: params.channel === "pos" ? now : null,
      created_at: now,
      updated_at: now,
    };

    const invoice: Invoice = {
      id: crypto.randomUUID(),
      invoice_number: invoiceNumber,
      order_id: orderId,
      subtotal_paise: subtotal,
      discount_paise: extraDiscount,
      gst_paise: adjustedGst,
      delivery_charge_paise: deliveryCharge,
      total_paise: grandTotal,
      issued_at: now,
    };

    state.orders.unshift(order);
    state.order_items.push(...resolvedItems);
    state.payments.unshift(payment);
    state.invoices.unshift(invoice);
    writeState(state);

    return { ...order, items: resolvedItems, payment, invoice };
  },

  async listOrders(filters?: {
    channel?: "online" | "pos";
    status?: string;
    customerId?: string;
    search?: string;
  }): Promise<Order[]> {
    const state = readState();
    let list = state.orders.slice();
    if (filters?.channel) list = list.filter((o) => o.channel === filters.channel);
    if (filters?.status && filters.status !== "all") {
      list = list.filter((o) => o.order_status === filters.status || o.payment_status === filters.status);
    }
    if (filters?.customerId) list = list.filter((o) => o.customer_id === filters.customerId);
    if (filters?.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (o) =>
          o.order_number.toLowerCase().includes(q) ||
          o.customer_name.toLowerCase().includes(q) ||
          (o.customer_phone && o.customer_phone.toLowerCase().includes(q)) ||
          (o.customer_email && o.customer_email.toLowerCase().includes(q))
      );
    }
    list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return list.map((o) => hydrateOrder(state, o));
  },

  async getOrderById(id: string): Promise<Order | null> {
    const state = readState();
    const o = state.orders.find((x) => x.id === id);
    return o ? hydrateOrder(state, o) : null;
  },

  async getOrderByNumber(orderNumber: string, phone?: string): Promise<Order | null> {
    const state = readState();
    const num = orderNumber.trim().toLowerCase();
    const o = state.orders.find((x) => x.order_number.toLowerCase() === num);
    if (!o) return null;
    if (phone) {
      const cleaned = phone.replace(/\D/g, "").slice(-10);
      const orderPhone = (o.customer_phone || "").replace(/\D/g, "").slice(-10);
      if (cleaned && orderPhone && cleaned !== orderPhone) return null;
    }
    return hydrateOrder(state, o);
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
    const state = readState();
    const order = state.orders.find((x) => x.id === id);
    if (!order) return null;
    const now = new Date().toISOString();
    const payment = state.payments.find((p) => p.order_id === id);

    if (params.payment_action === "approve" && payment) {
      payment.status = "approved";
      payment.verified_by = params.adminId ?? null;
      payment.verified_at = now;
      payment.rejection_reason = null;
      payment.updated_at = now;
      order.payment_status = "paid";
      if (order.order_status === "pending") order.order_status = "confirmed";
    } else if (params.payment_action === "reject" && payment) {
      payment.status = "rejected";
      payment.verified_by = params.adminId ?? null;
      payment.verified_at = now;
      payment.rejection_reason = params.rejection_reason || "Payment could not be verified";
      payment.updated_at = now;
      order.payment_status = "rejected";
    } else if (params.payment_action === "reset_pending" && payment) {
      payment.status = order.payment_method === "upi_qr" ? "verification_pending" : "pending";
      payment.verified_by = null;
      payment.verified_at = null;
      payment.rejection_reason = null;
      payment.updated_at = now;
      order.payment_status = order.payment_method === "upi_qr" ? "verification_pending" : "pending";
    }

    if (params.payment_status !== undefined) {
      order.payment_status = params.payment_status;
      if (payment) {
        if (params.payment_status === "paid") {
          payment.status = "approved";
          payment.verified_by = params.adminId ?? null;
          payment.verified_at = now;
          payment.rejection_reason = null;
        } else if (params.payment_status === "rejected" || params.payment_status === "failed") {
          payment.status = "rejected";
          payment.verified_by = params.adminId ?? null;
          payment.verified_at = now;
        } else if (params.payment_status === "refunded" || params.payment_status === "partially_refunded") {
          payment.status = "refunded";
        } else if (params.payment_status === "verification_pending") {
          payment.status = "verification_pending";
          payment.rejection_reason = null;
        } else if (params.payment_status === "pending") {
          payment.status = "pending";
          payment.rejection_reason = null;
        }
        payment.updated_at = now;
      }
    }

    if (params.payment_method !== undefined) {
      order.payment_method = params.payment_method;
      if (payment) {
        payment.method = params.payment_method;
        payment.updated_at = now;
      }
    }
    if (params.transaction_ref !== undefined && payment) {
      payment.transaction_ref = params.transaction_ref || null;
      payment.updated_at = now;
    }
    if (params.rejection_reason !== undefined && params.payment_action !== "approve" && payment) {
      payment.rejection_reason = params.rejection_reason || null;
      payment.updated_at = now;
    }

    if (params.order_status) {
      const prevStatus = order.order_status;
      order.order_status = params.order_status;
      if (
        params.order_status === "cancelled" &&
        prevStatus !== "cancelled" &&
        prevStatus !== "returned"
      ) {
        const items = state.order_items.filter((i) => i.order_id === id);
        for (const item of items) {
          if (!item.product_id) continue;
          const p = state.products.find((x) => x.id === item.product_id);
          if (!p) continue;
          const prev = p.stock_qty;
          p.stock_qty = prev + item.quantity;
          p.updated_at = now;
          state.inventory_movements.unshift({
            id: crypto.randomUUID(),
            product_id: p.id,
            variant_id: item.variant_id,
            movement_type: "cancellation",
            quantity_delta: item.quantity,
            previous_qty: prev,
            new_qty: p.stock_qty,
            reference_type: "order",
            reference_id: order.order_number,
            reason: `Restocked after order cancellation (${order.order_number})`,
            created_by: params.adminId ?? null,
            created_at: now,
          });
        }
      }
      if (params.order_status === "delivered" && order.payment_method === "cod" && !params.payment_status) {
        order.payment_status = "paid";
        if (payment) {
          payment.status = "approved";
          payment.verified_at = now;
          payment.updated_at = now;
        }
      }
    }

    if (params.customer_name !== undefined) order.customer_name = params.customer_name;
    if (params.customer_email !== undefined) order.customer_email = params.customer_email || null;
    if (params.customer_phone !== undefined) order.customer_phone = params.customer_phone || null;
    if (params.shipping_address !== undefined) order.shipping_address = params.shipping_address || null;
    if (params.shipping_city !== undefined) order.shipping_city = params.shipping_city || null;
    if (params.shipping_state !== undefined) order.shipping_state = params.shipping_state || null;
    if (params.shipping_pincode !== undefined) order.shipping_pincode = params.shipping_pincode || null;
    if (params.notes !== undefined) order.notes = params.notes || null;
    order.updated_at = now;
    writeState(state);
    return hydrateOrder(state, order);
  },

  async deleteOrder(
    id: string,
    opts?: { restockItems?: boolean; adminId?: string | null }
  ): Promise<{ deleted: boolean; orderNumber?: string }> {
    const state = readState();
    const order = state.orders.find((x) => x.id === id);
    if (!order) return { deleted: false };
    const now = new Date().toISOString();

    if (opts?.restockItems && order.order_status !== "cancelled" && order.order_status !== "returned") {
      const items = state.order_items.filter((i) => i.order_id === id);
      for (const item of items) {
        if (!item.product_id) continue;
        const p = state.products.find((x) => x.id === item.product_id);
        if (!p) continue;
        const prev = p.stock_qty;
        p.stock_qty = prev + item.quantity;
        p.updated_at = now;
        state.inventory_movements.unshift({
          id: crypto.randomUUID(),
          product_id: p.id,
          variant_id: item.variant_id,
          movement_type: "cancellation",
          quantity_delta: item.quantity,
          previous_qty: prev,
          new_qty: p.stock_qty,
          reference_type: "order_delete",
          reference_id: order.order_number,
          reason: `Restocked after order deletion (${order.order_number})`,
          created_by: opts.adminId ?? null,
          created_at: now,
        });
      }
    }

    const retIds = new Set(state.returns.filter((r) => r.order_id === id).map((r) => r.id));
    state.return_items = state.return_items.filter((ri) => !retIds.has(ri.return_id));
    state.returns = state.returns.filter((r) => r.order_id !== id);
    state.order_items = state.order_items.filter((i) => i.order_id !== id);
    state.payments = state.payments.filter((p) => p.order_id !== id);
    state.invoices = state.invoices.filter((inv) => inv.order_id !== id);
    state.orders = state.orders.filter((o) => o.id !== id);
    writeState(state);
    return { deleted: true, orderNumber: order.order_number };
  },

  // ---------- Returns ----------
  async listReturns(): Promise<ReturnRecord[]> {
    const state = readState();
    return state.returns
      .slice()
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((r) => ({
        ...r,
        order_number: state.orders.find((o) => o.id === r.order_id)?.order_number || "-",
        items: state.return_items.filter((ri) => ri.return_id === r.id),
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
    const state = readState();
    const order = state.orders.find((o) => o.id === input.order_id);
    if (!order) throw new Error("Order not found");
    const now = new Date().toISOString();
    const returnId = crypto.randomUUID();
    const returnNumber = generateCode("RET");
    const totalRefund = input.items.reduce((acc, i) => acc + i.refund_paise, 0);

    const createdItems: ReturnItem[] = [];
    for (const item of input.items) {
      createdItems.push({
        id: crypto.randomUUID(),
        return_id: returnId,
        order_item_id: item.order_item_id ?? null,
        product_id: item.product_id ?? null,
        variant_id: item.variant_id ?? null,
        product_name: item.product_name,
        quantity: item.quantity,
        refund_paise: item.refund_paise,
      });

      if (input.restock_items && item.product_id) {
        const p = state.products.find((x) => x.id === item.product_id);
        if (p) {
          const prev = p.stock_qty;
          p.stock_qty = prev + item.quantity;
          p.updated_at = now;
          state.inventory_movements.unshift({
            id: crypto.randomUUID(),
            product_id: p.id,
            variant_id: item.variant_id ?? null,
            movement_type: "return",
            quantity_delta: item.quantity,
            previous_qty: prev,
            new_qty: p.stock_qty,
            reference_type: "return",
            reference_id: returnNumber,
            reason: `Returned from ${order.order_number}: ${input.reason}`,
            created_by: input.adminId ?? null,
            created_at: now,
          });
        }
      }
    }

    order.order_status = "returned";
    order.payment_status = totalRefund >= order.total_paise ? "refunded" : "partially_refunded";
    order.updated_at = now;

    const record: ReturnRecord = {
      id: returnId,
      return_number: returnNumber,
      order_id: order.id,
      order_number: order.order_number,
      reason: input.reason,
      refund_amount_paise: totalRefund,
      refund_method: input.refund_method,
      status: "processed",
      restock_items: input.restock_items,
      processed_by: input.adminId ?? null,
      created_at: now,
    };

    state.returns.unshift(record);
    state.return_items.push(...createdItems);
    writeState(state);
    return { ...record, items: createdItems };
  },

  // ---------- Settings & CMS ----------
  async getStoreSettings(): Promise<StoreSettings> {
    return readState().store_settings;
  },
  async updateStoreSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
    const state = readState();
    Object.assign(state.store_settings, patch, { id: 1, updated_at: new Date().toISOString() });
    writeState(state);
    return state.store_settings;
  },
  async getWebsiteContent(): Promise<WebsiteContentMap> {
    return readState().website_content;
  },
  async updateWebsiteContentSection<K extends keyof WebsiteContentMap>(
    key: K,
    content: WebsiteContentMap[K]
  ): Promise<WebsiteContentMap> {
    const state = readState();
    state.website_content[key] = content;
    writeState(state);
    return state.website_content;
  },
};
