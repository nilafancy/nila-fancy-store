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
