-- ============================================================================
-- NILA FANCY STORE — Migration 0001: Initial PostgreSQL Schema
-- All monetary amounts are stored as BIGINT integer paise (₹1.00 = 100 paise)
-- to eliminate floating-point rounding errors.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. admin_profiles
CREATE TABLE IF NOT EXISTS admin_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT 'Store Administrator',
  email TEXT UNIQUE,
  role TEXT NOT NULL DEFAULT 'super_admin' CHECK (role IN ('super_admin', 'manager', 'cashier', 'staff')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. customers
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT,
  password_hash TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  pincode TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers (phone);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers (email);

-- 3. categories
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  image_public_id TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories (slug);

-- 4. products
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  sku TEXT NOT NULL UNIQUE,
  barcode TEXT UNIQUE,
  short_description TEXT,
  description TEXT,
  price_paise BIGINT NOT NULL CHECK (price_paise >= 0),
  purchase_price_paise BIGINT NOT NULL DEFAULT 0 CHECK (purchase_price_paise >= 0),
  discount_type TEXT NOT NULL DEFAULT 'none' CHECK (discount_type IN ('none', 'percent', 'flat')),
  discount_value INTEGER NOT NULL DEFAULT 0 CHECK (discount_value >= 0),
  gst_percent NUMERIC(5, 2) NOT NULL DEFAULT 18.00 CHECK (gst_percent >= 0 AND gst_percent <= 28),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  min_stock_qty INTEGER NOT NULL DEFAULT 5 CHECK (min_stock_qty >= 0),
  unit TEXT NOT NULL DEFAULT 'pcs',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_products_category ON products (category_id);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products (sku);
CREATE INDEX IF NOT EXISTS idx_products_barcode ON products (barcode);
CREATE INDEX IF NOT EXISTS idx_products_active_featured ON products (is_active, is_archived, is_featured);
CREATE INDEX IF NOT EXISTS idx_products_stock ON products (stock_qty, min_stock_qty);

-- 5. product_images
CREATE TABLE IF NOT EXISTS product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  public_id TEXT,
  alt_text TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images (product_id, sort_order);

-- 6. product_variants
CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sku TEXT UNIQUE,
  barcode TEXT UNIQUE,
  price_paise BIGINT CHECK (price_paise IS NULL OR price_paise >= 0),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON product_variants (product_id);

-- 7. suppliers
CREATE TABLE IF NOT EXISTS suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  gst_number TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. purchases
CREATE TABLE IF NOT EXISTS purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_number TEXT NOT NULL UNIQUE,
  supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  invoice_ref TEXT,
  purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
  subtotal_paise BIGINT NOT NULL DEFAULT 0 CHECK (subtotal_paise >= 0),
  gst_paise BIGINT NOT NULL DEFAULT 0 CHECK (gst_paise >= 0),
  total_paise BIGINT NOT NULL DEFAULT 0 CHECK (total_paise >= 0),
  payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'pending', 'partial')),
  notes TEXT,
  created_by UUID REFERENCES admin_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_purchases_supplier ON purchases (supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchases_date ON purchases (purchase_date DESC);

-- 9. purchase_items
CREATE TABLE IF NOT EXISTS purchase_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id UUID NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_cost_paise BIGINT NOT NULL CHECK (unit_cost_paise >= 0),
  gst_percent NUMERIC(5, 2) NOT NULL DEFAULT 0,
  total_paise BIGINT NOT NULL CHECK (total_paise >= 0)
);
CREATE INDEX IF NOT EXISTS idx_purchase_items_purchase ON purchase_items (purchase_id);
CREATE INDEX IF NOT EXISTS idx_purchase_items_product ON purchase_items (product_id);

-- 10. orders
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  channel TEXT NOT NULL DEFAULT 'online' CHECK (channel IN ('online', 'pos')),
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT,
  shipping_address TEXT,
  shipping_city TEXT,
  shipping_state TEXT,
  shipping_pincode TEXT,
  subtotal_paise BIGINT NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise BIGINT NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  gst_paise BIGINT NOT NULL DEFAULT 0 CHECK (gst_paise >= 0),
  delivery_charge_paise BIGINT NOT NULL DEFAULT 0 CHECK (delivery_charge_paise >= 0),
  total_paise BIGINT NOT NULL CHECK (total_paise >= 0),
  order_status TEXT NOT NULL DEFAULT 'pending' CHECK (order_status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('upi_qr', 'cod', 'pay_at_store', 'cash', 'upi', 'split')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'verification_pending', 'paid', 'failed', 'rejected', 'refunded', 'partially_refunded')),
  notes TEXT,
  cash_received_paise BIGINT,
  balance_paise BIGINT,
  created_by_admin UUID REFERENCES admin_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_orders_channel ON orders (channel);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (order_status, payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);

-- 11. order_items
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  sku TEXT NOT NULL,
  variant_name TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_paise BIGINT NOT NULL CHECK (unit_price_paise >= 0),
  unit_cost_paise BIGINT NOT NULL DEFAULT 0 CHECK (unit_cost_paise >= 0),
  discount_paise BIGINT NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  gst_percent NUMERIC(5, 2) NOT NULL DEFAULT 0,
  gst_paise BIGINT NOT NULL DEFAULT 0 CHECK (gst_paise >= 0),
  total_paise BIGINT NOT NULL CHECK (total_paise >= 0)
);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items (product_id);

-- 12. payments
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('upi_qr', 'cod', 'pay_at_store', 'cash', 'upi', 'split')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise >= 0),
  cash_amount_paise BIGINT,
  upi_amount_paise BIGINT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verification_pending', 'approved', 'rejected', 'refunded')),
  transaction_ref TEXT,
  screenshot_url TEXT,
  screenshot_public_id TEXT,
  rejection_reason TEXT,
  verified_by UUID REFERENCES admin_profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments (order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments (status);

-- 13. invoices
CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL UNIQUE,
  order_id UUID NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  subtotal_paise BIGINT NOT NULL,
  discount_paise BIGINT NOT NULL DEFAULT 0,
  gst_paise BIGINT NOT NULL DEFAULT 0,
  delivery_charge_paise BIGINT NOT NULL DEFAULT 0,
  total_paise BIGINT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_invoices_number ON invoices (invoice_number);

-- 14. returns
CREATE TABLE IF NOT EXISTS returns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  return_number TEXT NOT NULL UNIQUE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  reason TEXT NOT NULL,
  refund_amount_paise BIGINT NOT NULL DEFAULT 0 CHECK (refund_amount_paise >= 0),
  refund_method TEXT NOT NULL DEFAULT 'cash' CHECK (refund_method IN ('cash', 'upi', 'store_credit', 'original')),
  status TEXT NOT NULL DEFAULT 'processed' CHECK (status IN ('requested', 'approved', 'processed', 'rejected')),
  restock_items BOOLEAN NOT NULL DEFAULT TRUE,
  processed_by UUID REFERENCES admin_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_returns_order ON returns (order_id);

-- 15. return_items
CREATE TABLE IF NOT EXISTS return_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  return_id UUID NOT NULL REFERENCES returns(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES order_items(id) ON DELETE SET NULL,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  refund_paise BIGINT NOT NULL CHECK (refund_paise >= 0)
);
CREATE INDEX IF NOT EXISTS idx_return_items_return ON return_items (return_id);

-- 16. inventory_movements
CREATE TABLE IF NOT EXISTS inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('stock_in', 'stock_out', 'sale', 'return', 'adjustment', 'purchase', 'cancellation')),
  quantity_delta INTEGER NOT NULL,
  previous_qty INTEGER NOT NULL,
  new_qty INTEGER NOT NULL CHECK (new_qty >= 0),
  reference_type TEXT,
  reference_id TEXT,
  reason TEXT,
  created_by UUID REFERENCES admin_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_product ON inventory_movements (product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_created ON inventory_movements (created_at DESC);

-- 17. store_settings (singleton row id = 1)
CREATE TABLE IF NOT EXISTS store_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  store_name TEXT NOT NULL DEFAULT 'NILA FANCY STORE',
  tagline TEXT NOT NULL DEFAULT 'Shop • Shine • Smile',
  logo_url TEXT DEFAULT '/images/nila-logo.png',
  logo_public_id TEXT,
  phone TEXT DEFAULT '+91 98765 43210',
  whatsapp_number TEXT DEFAULT '919876543210',
  email TEXT DEFAULT 'care@nilafancystore.in',
  address TEXT DEFAULT '42 Blossom Arcade, Main Market Road, Chennai, Tamil Nadu 600001',
  gst_number TEXT DEFAULT '',
  opening_hours TEXT DEFAULT 'Mon – Sun: 10:00 AM – 9:00 PM',
  delivery_charge_paise BIGINT NOT NULL DEFAULT 6000 CHECK (delivery_charge_paise >= 0),
  free_delivery_threshold_paise BIGINT NOT NULL DEFAULT 99900 CHECK (free_delivery_threshold_paise >= 0),
  min_order_paise BIGINT NOT NULL DEFAULT 19900 CHECK (min_order_paise >= 0),
  default_gst_percent NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
  upi_id TEXT DEFAULT 'nilafancystore@upi',
  upi_account_name TEXT DEFAULT 'NILA FANCY STORE',
  payment_qr_url TEXT DEFAULT '',
  payment_qr_public_id TEXT,
  enable_upi_qr BOOLEAN NOT NULL DEFAULT TRUE,
  enable_cod BOOLEAN NOT NULL DEFAULT TRUE,
  enable_pay_at_store BOOLEAN NOT NULL DEFAULT TRUE,
  theme_primary TEXT NOT NULL DEFAULT '#D94B7F',
  theme_secondary TEXT NOT NULL DEFAULT '#FCEEF3',
  theme_accent TEXT NOT NULL DEFAULT '#CFD5DC',
  social_instagram TEXT DEFAULT '',
  social_facebook TEXT DEFAULT '',
  social_youtube TEXT DEFAULT '',
  seo_title TEXT DEFAULT 'NILA FANCY STORE | Hair Accessories, Jewellery, Cosmetics & Gifts',
  seo_description TEXT DEFAULT 'Shop curated hair accessories, cosmetics, oxidized & silver jewellery, bags, kids fancy items, and luxury gift hampers at NILA FANCY STORE.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. website_content (keyed CMS sections)
CREATE TABLE IF NOT EXISTS website_content (
  key TEXT PRIMARY KEY,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES admin_profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. audit_logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_type TEXT NOT NULL CHECK (actor_type IN ('admin', 'customer', 'system')),
  actor_id TEXT,
  actor_name TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs (entity_type, entity_id);

-- Supporting: wishlist_items
CREATE TABLE IF NOT EXISTS wishlist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (customer_id, product_id)
);

-- Supporting: login_attempts (server-side rate limiting)
CREATE TABLE IF NOT EXISTS login_attempts (
  key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_until TIMESTAMPTZ
);
-- ============================================================================
-- NILA FANCY STORE — Migration 0002: Row Level Security (RLS) Policies
-- Server routes use SUPABASE_SERVICE_ROLE_KEY for privileged admin operations.
-- Anon/authenticated browser clients are strictly limited by RLS.
-- ============================================================================

ALTER TABLE admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE return_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_attempts ENABLE ROW LEVEL SECURITY;

-- Public storefront read policies
CREATE POLICY "Public can read active categories"
  ON categories FOR SELECT USING (is_active = TRUE);

CREATE POLICY "Public can read active products"
  ON products FOR SELECT USING (is_active = TRUE AND is_archived = FALSE);

CREATE POLICY "Public can read product images"
  ON product_images FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM products p
      WHERE p.id = product_images.product_id AND p.is_active = TRUE AND p.is_archived = FALSE
    )
  );

CREATE POLICY "Public can read active variants"
  ON product_variants FOR SELECT USING (is_active = TRUE);

CREATE POLICY "Public can read store settings"
  ON store_settings FOR SELECT USING (TRUE);

CREATE POLICY "Public can read website content"
  ON website_content FOR SELECT USING (TRUE);

-- Authenticated customer policies (when using Supabase Auth JWT)
CREATE POLICY "Customers can read own profile"
  ON customers FOR SELECT USING (auth.uid() = auth_user_id);

CREATE POLICY "Customers can update own profile"
  ON customers FOR UPDATE USING (auth.uid() = auth_user_id)
  WITH CHECK (auth.uid() = auth_user_id);

CREATE POLICY "Customers can read own orders"
  ON orders FOR SELECT USING (
    customer_id IN (SELECT id FROM customers WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Customers can read own order items"
  ON order_items FOR SELECT USING (
    order_id IN (
      SELECT o.id FROM orders o
      JOIN customers c ON c.id = o.customer_id
      WHERE c.auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Customers can read own payments"
  ON payments FOR SELECT USING (
    order_id IN (
      SELECT o.id FROM orders o
      JOIN customers c ON c.id = o.customer_id
      WHERE c.auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Customers can read own invoices"
  ON invoices FOR SELECT USING (
    order_id IN (
      SELECT o.id FROM orders o
      JOIN customers c ON c.id = o.customer_id
      WHERE c.auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Customers manage own wishlist"
  ON wishlist_items FOR ALL USING (
    customer_id IN (SELECT id FROM customers WHERE auth_user_id = auth.uid())
  )
  WITH CHECK (
    customer_id IN (SELECT id FROM customers WHERE auth_user_id = auth.uid())
  );

-- Explicit deny-all for sensitive internal tables to anon/authenticated roles
-- (service_role bypasses RLS automatically on server-side API routes).
CREATE POLICY "No public access to admin_profiles"
  ON admin_profiles FOR ALL USING (FALSE);

CREATE POLICY "No public access to suppliers"
  ON suppliers FOR ALL USING (FALSE);

CREATE POLICY "No public access to purchases"
  ON purchases FOR ALL USING (FALSE);

CREATE POLICY "No public access to purchase_items"
  ON purchase_items FOR ALL USING (FALSE);

CREATE POLICY "No public access to inventory_movements"
  ON inventory_movements FOR ALL USING (FALSE);

CREATE POLICY "No public access to returns"
  ON returns FOR ALL USING (FALSE);

CREATE POLICY "No public access to return_items"
  ON return_items FOR ALL USING (FALSE);

CREATE POLICY "No public access to audit_logs"
  ON audit_logs FOR ALL USING (FALSE);

CREATE POLICY "No public access to login_attempts"
  ON login_attempts FOR ALL USING (FALSE);
-- ============================================================================
-- NILA FANCY STORE — Migration 0003: Triggers & Atomic Transaction Functions
-- Ensures atomic stock deduction (no negative inventory/overselling),
-- automatic timestamps, and transactional order/purchase/return flows.
-- ============================================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_admin_profiles_updated ON admin_profiles;
CREATE TRIGGER trg_admin_profiles_updated BEFORE UPDATE ON admin_profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_customers_updated ON customers;
CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated ON categories;
CREATE TRIGGER trg_categories_updated BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated ON products;
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_product_variants_updated ON product_variants;
CREATE TRIGGER trg_product_variants_updated BEFORE UPDATE ON product_variants FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated ON orders;
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_payments_updated ON payments;
CREATE TRIGGER trg_payments_updated BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_suppliers_updated ON suppliers;
CREATE TRIGGER trg_suppliers_updated BEFORE UPDATE ON suppliers FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_store_settings_updated ON store_settings;
CREATE TRIGGER trg_store_settings_updated BEFORE UPDATE ON store_settings FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Atomic stock adjustment with movement record
CREATE OR REPLACE FUNCTION adjust_stock_atomic(
  p_product_id UUID,
  p_variant_id UUID,
  p_delta INTEGER,
  p_movement_type TEXT,
  p_reason TEXT,
  p_reference_type TEXT,
  p_reference_id TEXT,
  p_admin_id UUID
) RETURNS INTEGER AS $$
DECLARE
  v_prev INTEGER;
  v_new INTEGER;
BEGIN
  SELECT stock_qty INTO v_prev FROM products WHERE id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found: %', p_product_id;
  END IF;

  v_new := v_prev + p_delta;
  IF v_new < 0 THEN
    RAISE EXCEPTION 'Insufficient stock for product %. Available: %, requested delta: %', p_product_id, v_prev, p_delta;
  END IF;

  UPDATE products SET stock_qty = v_new WHERE id = p_product_id;

  IF p_variant_id IS NOT NULL THEN
    UPDATE product_variants
    SET stock_qty = GREATEST(0, stock_qty + p_delta)
    WHERE id = p_variant_id AND product_id = p_product_id;
  END IF;

  INSERT INTO inventory_movements (
    product_id, variant_id, movement_type, quantity_delta, previous_qty, new_qty,
    reference_type, reference_id, reason, created_by
  ) VALUES (
    p_product_id, p_variant_id, p_movement_type, p_delta, v_prev, v_new,
    p_reference_type, p_reference_id, p_reason, p_admin_id
  );

  RETURN v_new;
END;
$$ LANGUAGE plpgsql;

-- Atomic order creation (locks products, deducts stock, creates items/payment/invoice)
CREATE OR REPLACE FUNCTION create_order_atomic(
  p_order JSONB,
  p_items JSONB,
  p_payment JSONB,
  p_invoice_number TEXT,
  p_admin_id UUID DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_order_id UUID;
  v_item JSONB;
  v_product_id UUID;
  v_variant_id UUID;
  v_qty INTEGER;
  v_prev INTEGER;
  v_new INTEGER;
  v_prod_name TEXT;
BEGIN
  INSERT INTO orders (
    order_number, channel, customer_id, customer_name, customer_email, customer_phone,
    shipping_address, shipping_city, shipping_state, shipping_pincode,
    subtotal_paise, discount_paise, gst_paise, delivery_charge_paise, total_paise,
    order_status, payment_method, payment_status, notes,
    cash_received_paise, balance_paise, created_by_admin
  ) VALUES (
    p_order->>'order_number',
    COALESCE(p_order->>'channel', 'online'),
    NULLIF(p_order->>'customer_id', '')::UUID,
    p_order->>'customer_name',
    NULLIF(p_order->>'customer_email', ''),
    NULLIF(p_order->>'customer_phone', ''),
    NULLIF(p_order->>'shipping_address', ''),
    NULLIF(p_order->>'shipping_city', ''),
    NULLIF(p_order->>'shipping_state', ''),
    NULLIF(p_order->>'shipping_pincode', ''),
    (p_order->>'subtotal_paise')::BIGINT,
    COALESCE((p_order->>'discount_paise')::BIGINT, 0),
    COALESCE((p_order->>'gst_paise')::BIGINT, 0),
    COALESCE((p_order->>'delivery_charge_paise')::BIGINT, 0),
    (p_order->>'total_paise')::BIGINT,
    COALESCE(p_order->>'order_status', 'pending'),
    p_order->>'payment_method',
    COALESCE(p_order->>'payment_status', 'pending'),
    NULLIF(p_order->>'notes', ''),
    NULLIF(p_order->>'cash_received_paise', '')::BIGINT,
    NULLIF(p_order->>'balance_paise', '')::BIGINT,
    p_admin_id
  ) RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_variant_id := NULLIF(v_item->>'variant_id', '')::UUID;
    v_qty := (v_item->>'quantity')::INTEGER;

    SELECT name, stock_qty INTO v_prod_name, v_prev
    FROM products WHERE id = v_product_id FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found';
    END IF;

    IF v_prev < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for %. Available: %, Requested: %', v_prod_name, v_prev, v_qty;
    END IF;

    v_new := v_prev - v_qty;
    UPDATE products SET stock_qty = v_new WHERE id = v_product_id;

    IF v_variant_id IS NOT NULL THEN
      UPDATE product_variants SET stock_qty = stock_qty - v_qty
      WHERE id = v_variant_id AND stock_qty >= v_qty;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Insufficient variant stock for %', v_prod_name;
      END IF;
    END IF;

    INSERT INTO order_items (
      order_id, product_id, variant_id, product_name, sku, variant_name,
      quantity, unit_price_paise, unit_cost_paise, discount_paise, gst_percent, gst_paise, total_paise
    ) VALUES (
      v_order_id, v_product_id, v_variant_id, v_item->>'product_name', v_item->>'sku',
      NULLIF(v_item->>'variant_name', ''), v_qty,
      (v_item->>'unit_price_paise')::BIGINT,
      COALESCE((v_item->>'unit_cost_paise')::BIGINT, 0),
      COALESCE((v_item->>'discount_paise')::BIGINT, 0),
      COALESCE((v_item->>'gst_percent')::NUMERIC, 0),
      COALESCE((v_item->>'gst_paise')::BIGINT, 0),
      (v_item->>'total_paise')::BIGINT
    );

    INSERT INTO inventory_movements (
      product_id, variant_id, movement_type, quantity_delta, previous_qty, new_qty,
      reference_type, reference_id, reason, created_by
    ) VALUES (
      v_product_id, v_variant_id, 'sale', -v_qty, v_prev, v_new,
      'order', p_order->>'order_number',
      'Sold via ' || COALESCE(p_order->>'channel', 'online'),
      p_admin_id
    );
  END LOOP;

  INSERT INTO payments (
    order_id, method, amount_paise, cash_amount_paise, upi_amount_paise,
    status, transaction_ref, screenshot_url, screenshot_public_id
  ) VALUES (
    v_order_id,
    p_payment->>'method',
    (p_payment->>'amount_paise')::BIGINT,
    NULLIF(p_payment->>'cash_amount_paise', '')::BIGINT,
    NULLIF(p_payment->>'upi_amount_paise', '')::BIGINT,
    COALESCE(p_payment->>'status', 'pending'),
    NULLIF(p_payment->>'transaction_ref', ''),
    NULLIF(p_payment->>'screenshot_url', ''),
    NULLIF(p_payment->>'screenshot_public_id', '')
  );

  INSERT INTO invoices (
    invoice_number, order_id, subtotal_paise, discount_paise,
    gst_paise, delivery_charge_paise, total_paise
  ) VALUES (
    p_invoice_number, v_order_id,
    (p_order->>'subtotal_paise')::BIGINT,
    COALESCE((p_order->>'discount_paise')::BIGINT, 0),
    COALESCE((p_order->>'gst_paise')::BIGINT, 0),
    COALESCE((p_order->>'delivery_charge_paise')::BIGINT, 0),
    (p_order->>'total_paise')::BIGINT
  );

  RETURN v_order_id;
END;
$$ LANGUAGE plpgsql;
