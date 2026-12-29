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
