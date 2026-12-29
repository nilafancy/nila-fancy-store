import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required").max(80),
  password: z.string().min(1, "Password is required").max(128),
});

export const adminCredentialsUpdateSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newUsername: z.string().trim().min(3).max(50).regex(/^[A-Za-z0-9_.-]+$/, "Letters, numbers, _, ., - only").optional(),
  newPassword: z.string().min(4, "Password must be at least 4 characters").max(128).optional(),
  fullName: z.string().trim().min(2).max(100).optional(),
  email: z.string().email().optional().or(z.literal("")),
});

export const customerRegisterSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(100),
  email: z.string().trim().email("Valid email is required").max(150),
  phone: z.string().trim().min(8, "Valid phone number is required").max(20),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
});

export const customerLoginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export const customerProfileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(20).optional().nullable(),
  address_line1: z.string().trim().max(200).optional().nullable(),
  address_line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  pincode: z.string().trim().max(12).optional().nullable(),
});

export const productSchema = z.object({
  category_id: z.string().uuid().or(z.string().min(1)).nullable().optional(),
  name: z.string().trim().min(2, "Product name is required").max(160),
  slug: z.string().trim().max(180).optional(),
  sku: z.string().trim().min(2, "SKU is required").max(60),
  barcode: z.string().trim().max(64).optional().nullable(),
  short_description: z.string().trim().max(300).optional().nullable(),
  description: z.string().trim().max(4000).optional().nullable(),
  price_paise: z.number().int().min(0),
  purchase_price_paise: z.number().int().min(0).default(0),
  discount_type: z.enum(["none", "percent", "flat"]).default("none"),
  discount_value: z.number().int().min(0).default(0),
  gst_percent: z.number().min(0).max(28).default(12),
  stock_qty: z.number().int().min(0).default(0),
  min_stock_qty: z.number().int().min(0).default(5),
  unit: z.string().trim().max(20).default("pcs"),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  tags: z.array(z.string().trim().max(40)).default([]),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        public_id: z.string().nullable().optional(),
        alt_text: z.string().nullable().optional(),
        is_primary: z.boolean().optional(),
      })
    )
    .optional(),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1).max(100),
        sku: z.string().trim().max(60).nullable().optional(),
        barcode: z.string().trim().max(64).nullable().optional(),
        price_paise: z.number().int().min(0).nullable().optional(),
        stock_qty: z.number().int().min(0).default(0),
        attributes: z.record(z.string(), z.string()).default({}),
        is_active: z.boolean().default(true),
      })
    )
    .optional(),
});

export const productUpdateSchema = z.object({
  category_id: z.string().uuid().or(z.string().min(1)).nullable().optional(),
  name: z.string().trim().min(2).max(160).optional(),
  slug: z.string().trim().max(180).optional(),
  sku: z.string().trim().min(2).max(60).optional(),
  barcode: z.string().trim().max(64).optional().nullable(),
  short_description: z.string().trim().max(300).optional().nullable(),
  description: z.string().trim().max(4000).optional().nullable(),
  price_paise: z.number().int().min(0).optional(),
  purchase_price_paise: z.number().int().min(0).optional(),
  discount_type: z.enum(["none", "percent", "flat"]).optional(),
  discount_value: z.number().int().min(0).optional(),
  gst_percent: z.number().min(0).max(28).optional(),
  stock_qty: z.number().int().min(0).optional(),
  min_stock_qty: z.number().int().min(0).optional(),
  unit: z.string().trim().max(20).optional(),
  is_featured: z.boolean().optional(),
  is_active: z.boolean().optional(),
  tags: z.array(z.string().trim().max(40)).optional(),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        public_id: z.string().nullable().optional(),
        alt_text: z.string().nullable().optional(),
        is_primary: z.boolean().optional(),
      })
    )
    .optional(),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1).max(100),
        sku: z.string().trim().max(60).nullable().optional(),
        barcode: z.string().trim().max(64).nullable().optional(),
        price_paise: z.number().int().min(0).nullable().optional(),
        stock_qty: z.number().int().min(0).default(0),
        attributes: z.record(z.string(), z.string()).default({}),
        is_active: z.boolean().default(true),
      })
    )
    .optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(400).optional().nullable(),
  image_url: z.string().max(500).optional().nullable(),
  image_public_id: z.string().max(200).optional().nullable(),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const checkoutOrderSchema = z.object({
  customer_name: z.string().trim().min(2, "Full name is required").max(120),
  customer_email: z.string().trim().email().optional().or(z.literal("")),
  customer_phone: z.string().trim().min(8, "Phone number is required").max(20),
  shipping_address: z.string().trim().max(400).optional().default(""),
  shipping_city: z.string().trim().max(100).optional().default(""),
  shipping_state: z.string().trim().max(100).optional().default(""),
  shipping_pincode: z.string().trim().max(12).optional().default(""),
  payment_method: z.enum(["upi_qr", "cod", "pay_at_store"]),
  transaction_ref: z.string().trim().max(120).optional().nullable(),
  screenshot_url: z.string().max(500).optional().nullable(),
  screenshot_public_id: z.string().max(200).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1),
        variant_id: z.string().nullable().optional(),
        quantity: z.number().int().min(1).max(999),
      })
    )
    .min(1, "Cart cannot be empty"),
});

export const posOrderSchema = z.object({
  customer_id: z.string().nullable().optional(),
  customer_name: z.string().trim().min(1).max(120).default("Walk-in Customer"),
  customer_phone: z.string().trim().max(20).optional().nullable(),
  customer_email: z.string().trim().email().optional().or(z.literal("")).nullable(),
  discount_paise: z.number().int().min(0).default(0),
  override_gst_percent: z.number().min(0).max(28).nullable().optional(),
  payment_method: z.enum(["cash", "upi", "split"]),
  cash_received_paise: z.number().int().min(0).optional().nullable(),
  upi_amount_paise: z.number().int().min(0).optional().nullable(),
  cash_amount_paise: z.number().int().min(0).optional().nullable(),
  transaction_ref: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1),
        variant_id: z.string().nullable().optional(),
        quantity: z.number().int().min(1).max(999),
      })
    )
    .min(1, "Add at least one product to bill"),
});

export const stockAdjustmentSchema = z.object({
  product_id: z.string().min(1),
  variant_id: z.string().nullable().optional(),
  movement_type: z.enum(["stock_in", "stock_out", "adjustment"]),
  quantity: z.number().int().min(1, "Quantity must be at least 1").max(100000),
  reason: z.string().trim().min(2, "Reason is required").max(300),
});

export const supplierSchema = z.object({
  name: z.string().trim().min(2).max(150),
  contact_person: z.string().trim().max(100).optional().nullable(),
  phone: z.string().trim().max(25).optional().nullable(),
  email: z.string().trim().email().optional().or(z.literal("")).nullable(),
  address: z.string().trim().max(400).optional().nullable(),
  gst_number: z.string().trim().max(30).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  is_active: z.boolean().default(true),
});

export const purchaseSchema = z.object({
  supplier_id: z.string().nullable().optional(),
  invoice_ref: z.string().trim().max(100).optional().nullable(),
  purchase_date: z.string().optional(),
  payment_status: z.enum(["paid", "pending", "partial"]).default("paid"),
  notes: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1),
        variant_id: z.string().nullable().optional(),
        quantity: z.number().int().min(1),
        unit_cost_paise: z.number().int().min(0),
        gst_percent: z.number().min(0).max(28).default(0),
      })
    )
    .min(1),
});

export const returnSchema = z.object({
  order_id: z.string().min(1),
  reason: z.string().trim().min(3, "Return reason is required").max(500),
  refund_method: z.enum(["cash", "upi", "store_credit", "original"]).default("cash"),
  restock_items: z.boolean().default(true),
  items: z
    .array(
      z.object({
        order_item_id: z.string().nullable().optional(),
        product_id: z.string().nullable().optional(),
        variant_id: z.string().nullable().optional(),
        product_name: z.string().min(1),
        quantity: z.number().int().min(1),
        refund_paise: z.number().int().min(0),
      })
    )
    .min(1),
});

export const orderStatusUpdateSchema = z.object({
  order_status: z
    .enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"])
    .optional(),
  payment_action: z.enum(["approve", "reject", "reset_pending"]).optional(),
  payment_status: z
    .enum(["pending", "verification_pending", "paid", "failed", "rejected", "refunded", "partially_refunded"])
    .optional(),
  payment_method: z
    .enum(["upi_qr", "cod", "pay_at_store", "cash", "upi", "split"])
    .optional(),
  transaction_ref: z.string().trim().max(120).optional().nullable(),
  rejection_reason: z.string().trim().max(300).optional().nullable(),
  customer_name: z.string().trim().min(1).max(120).optional(),
  customer_email: z.string().trim().email().optional().or(z.literal("")).nullable(),
  customer_phone: z.string().trim().max(25).optional().nullable(),
  shipping_address: z.string().trim().max(400).optional().nullable(),
  shipping_city: z.string().trim().max(100).optional().nullable(),
  shipping_state: z.string().trim().max(100).optional().nullable(),
  shipping_pincode: z.string().trim().max(12).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const bulkOrderActionSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "Select at least one order").max(100),
  action: z.enum(["update_status", "approve_payment", "reject_payment", "delete"]),
  order_status: z
    .enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"])
    .optional(),
  restock_items: z.boolean().default(true),
  rejection_reason: z.string().trim().max(300).optional().nullable(),
});
