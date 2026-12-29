export type AdminRole = "super_admin" | "manager" | "cashier" | "staff";
export type DiscountType = "none" | "percent" | "flat";
export type OrderChannel = "online" | "pos";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";
export type PaymentMethod =
  | "upi_qr"
  | "cod"
  | "pay_at_store"
  | "cash"
  | "upi"
  | "split";
export type PaymentStatus =
  | "pending"
  | "verification_pending"
  | "paid"
  | "failed"
  | "rejected"
  | "refunded"
  | "partially_refunded";
export type MovementType =
  | "stock_in"
  | "stock_out"
  | "sale"
  | "return"
  | "adjustment"
  | "purchase"
  | "cancellation";

export interface AdminProfile {
  id: string;
  username: string;
  password_hash: string;
  full_name: string;
  email: string | null;
  role: AdminRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  password_hash?: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  image_public_id: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  public_id: string | null;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
  created_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  price_paise: number | null;
  stock_qty: number;
  attributes: Record<string, string>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  sku: string;
  barcode: string | null;
  short_description: string | null;
  description: string | null;
  price_paise: number;
  purchase_price_paise: number;
  discount_type: DiscountType;
  discount_value: number;
  gst_percent: number;
  stock_qty: number;
  min_stock_qty: number;
  unit: string;
  is_featured: boolean;
  is_active: boolean;
  is_archived: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
  // Hydrated relations
  category?: Category | null;
  images?: ProductImage[];
  variants?: ProductVariant[];
}

export interface Supplier {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  gst_number: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PurchaseItem {
  id: string;
  purchase_id: string;
  product_id: string;
  variant_id: string | null;
  product_name?: string;
  quantity: number;
  unit_cost_paise: number;
  gst_percent: number;
  total_paise: number;
}

export interface Purchase {
  id: string;
  purchase_number: string;
  supplier_id: string | null;
  supplier_name?: string | null;
  invoice_ref: string | null;
  purchase_date: string;
  subtotal_paise: number;
  gst_paise: number;
  total_paise: number;
  payment_status: "paid" | "pending" | "partial";
  notes: string | null;
  created_by: string | null;
  created_at: string;
  items?: PurchaseItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  sku: string;
  variant_name: string | null;
  quantity: number;
  unit_price_paise: number;
  unit_cost_paise: number;
  discount_paise: number;
  gst_percent: number;
  gst_paise: number;
  total_paise: number;
}

export interface Payment {
  id: string;
  order_id: string;
  method: PaymentMethod;
  amount_paise: number;
  cash_amount_paise: number | null;
  upi_amount_paise: number | null;
  status: "pending" | "verification_pending" | "approved" | "rejected" | "refunded";
  transaction_ref: string | null;
  screenshot_url: string | null;
  screenshot_public_id: string | null;
  rejection_reason: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  order_id: string;
  subtotal_paise: number;
  discount_paise: number;
  gst_paise: number;
  delivery_charge_paise: number;
  total_paise: number;
  issued_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  channel: OrderChannel;
  customer_id: string | null;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  shipping_address: string | null;
  shipping_city: string | null;
  shipping_state: string | null;
  shipping_pincode: string | null;
  subtotal_paise: number;
  discount_paise: number;
  gst_paise: number;
  delivery_charge_paise: number;
  total_paise: number;
  order_status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  notes: string | null;
  cash_received_paise: number | null;
  balance_paise: number | null;
  created_by_admin: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  payment?: Payment | null;
  invoice?: Invoice | null;
}

export interface ReturnItem {
  id: string;
  return_id: string;
  order_item_id: string | null;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  quantity: number;
  refund_paise: number;
}

export interface ReturnRecord {
  id: string;
  return_number: string;
  order_id: string;
  order_number?: string;
  reason: string;
  refund_amount_paise: number;
  refund_method: "cash" | "upi" | "store_credit" | "original";
  status: "requested" | "approved" | "processed" | "rejected";
  restock_items: boolean;
  processed_by: string | null;
  created_at: string;
  items?: ReturnItem[];
}

export interface InventoryMovement {
  id: string;
  product_id: string;
  product_name?: string;
  sku?: string;
  variant_id: string | null;
  movement_type: MovementType;
  quantity_delta: number;
  previous_qty: number;
  new_qty: number;
  reference_type: string | null;
  reference_id: string | null;
  reason: string | null;
  created_by: string | null;
  created_at: string;
}

export interface StoreSettings {
  id: number;
  store_name: string;
  tagline: string;
  logo_url: string;
  logo_public_id: string | null;
  phone: string;
  whatsapp_number: string;
  email: string;
  address: string;
  gst_number: string;
  opening_hours: string;
  delivery_charge_paise: number;
  free_delivery_threshold_paise: number;
  min_order_paise: number;
  default_gst_percent: number;
  upi_id: string;
  upi_account_name: string;
  payment_qr_url: string;
  payment_qr_public_id: string | null;
  enable_upi_qr: boolean;
  enable_cod: boolean;
  enable_pay_at_store: boolean;
  theme_primary: string;
  theme_secondary: string;
  theme_accent: string;
  social_instagram: string;
  social_facebook: string;
  social_youtube: string;
  seo_title: string;
  seo_description: string;
  updated_at: string;
}

export interface WebsiteContentMap {
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    secondaryLabel: string;
    secondaryHref: string;
    bannerUrl: string;
    bannerPublicId?: string;
  };
  promo: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    bannerUrl: string;
    bannerPublicId?: string;
  };
  announcement: {
    enabled: boolean;
    text: string;
  };
  about: {
    title: string;
    story: string;
    highlights: { title: string; description: string }[];
  };
  footer: {
    description: string;
    copyright: string;
  };
  navigation: {
    links: { label: string; href: string }[];
  };
}

export interface AuditLog {
  id: string;
  actor_type: "admin" | "customer" | "system";
  actor_id: string | null;
  actor_name: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export interface WishlistItem {
  id: string;
  customer_id: string;
  product_id: string;
  created_at: string;
}

export interface SessionPayload {
  sub: string;
  role: "admin" | "customer";
  adminRole?: AdminRole;
  name: string;
  username?: string;
  email?: string | null;
  exp: number;
}
