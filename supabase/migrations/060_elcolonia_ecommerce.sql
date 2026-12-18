-- ============================================================
-- 060_elcolonia_ecommerce.sql
-- El Colonia — Commerce CRM e-commerce schema extension.
--
-- Idempotent migration (safe to re-run). Extends the existing
-- multi-tenant wacrm schema (account_id + is_account_member RLS)
-- without altering or deleting any prior table or data.
-- ============================================================

-- 1. Extend contacts with customer lifetime value & consent metadata
ALTER TABLE contacts
  ADD COLUMN IF NOT EXISTS total_spent NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS order_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS lifetime_value NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_purchase_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS marketing_consent TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS consent_updated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS customer_source TEXT DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS woo_customer_id TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'contacts_marketing_consent_check'
  ) THEN
    ALTER TABLE contacts
      ADD CONSTRAINT contacts_marketing_consent_check
      CHECK (marketing_consent IN ('opted_in', 'pending', 'opted_out'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_contacts_account_woo_customer
  ON contacts(account_id, woo_customer_id)
  WHERE woo_customer_id IS NOT NULL;

-- 2. Products catalog (WooCommerce sync-ready)
CREATE TABLE IF NOT EXISTS ec_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  woo_product_id TEXT,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  collection TEXT,
  price_inr NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (price_inr >= 0),
  regular_price_inr NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (regular_price_inr >= 0),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  stock_status TEXT NOT NULL DEFAULT 'in_stock'
    CHECK (stock_status IN ('in_stock', 'low_stock', 'out_of_stock')),
  description TEXT,
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(account_id, sku)
);

CREATE INDEX IF NOT EXISTS idx_ec_products_account_cat ON ec_products(account_id, category);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ec_products_account_woo
  ON ec_products(account_id, woo_product_id)
  WHERE woo_product_id IS NOT NULL;

ALTER TABLE ec_products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members can read ec_products" ON ec_products;
DROP POLICY IF EXISTS "Admins can write ec_products" ON ec_products;
CREATE POLICY "Members can read ec_products" ON ec_products
  FOR SELECT USING (is_account_member(account_id, 'viewer'));
CREATE POLICY "Admins can write ec_products" ON ec_products
  FOR ALL USING (is_account_member(account_id, 'admin'))
  WITH CHECK (is_account_member(account_id, 'admin'));

-- 3. Orders
CREATE TABLE IF NOT EXISTS ec_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
  woo_order_id TEXT,
  order_number TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  customer_email TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  coupon_code TEXT,
  shipping_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'cod_pending', 'failed', 'refunded')),
  payment_method TEXT DEFAULT 'UPI',
  status TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN (
      'pending_payment', 'confirmed', 'processing',
      'shipped', 'delivered', 'cancelled', 'refunded'
    )),
  courier_name TEXT,
  tracking_number TEXT,
  tracking_url TEXT,
  shipping_address TEXT,
  status_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(account_id, order_number)
);

CREATE INDEX IF NOT EXISTS idx_ec_orders_account_status ON ec_orders(account_id, status);
CREATE INDEX IF NOT EXISTS idx_ec_orders_contact ON ec_orders(contact_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ec_orders_account_woo
  ON ec_orders(account_id, woo_order_id)
  WHERE woo_order_id IS NOT NULL;

ALTER TABLE ec_orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members can read ec_orders" ON ec_orders;
DROP POLICY IF EXISTS "Agents can manage ec_orders" ON ec_orders;
CREATE POLICY "Members can read ec_orders" ON ec_orders
  FOR SELECT USING (is_account_member(account_id, 'viewer'));
CREATE POLICY "Agents can manage ec_orders" ON ec_orders
  FOR ALL USING (is_account_member(account_id, 'agent'))
  WITH CHECK (is_account_member(account_id, 'agent'));

-- 4. Abandoned Carts
CREATE TABLE IF NOT EXISTS ec_abandoned_carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
  cart_token TEXT NOT NULL,
  customer_name TEXT,
  customer_phone TEXT,
  customer_email TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  cart_total_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  coupon_code TEXT,
  recovery_status TEXT NOT NULL DEFAULT 'abandoned'
    CHECK (recovery_status IN ('abandoned', 'reminded', 'recovered', 'expired', 'opted_out')),
  reminder_count INTEGER NOT NULL DEFAULT 0,
  last_reminder_at TIMESTAMPTZ,
  recovered_order_id UUID REFERENCES ec_orders(id) ON DELETE SET NULL,
  abandoned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(account_id, cart_token)
);

CREATE INDEX IF NOT EXISTS idx_ec_abandoned_carts_account_status
  ON ec_abandoned_carts(account_id, recovery_status);

ALTER TABLE ec_abandoned_carts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members can read ec_abandoned_carts" ON ec_abandoned_carts;
DROP POLICY IF EXISTS "Agents can manage ec_abandoned_carts" ON ec_abandoned_carts;
CREATE POLICY "Members can read ec_abandoned_carts" ON ec_abandoned_carts
  FOR SELECT USING (is_account_member(account_id, 'viewer'));
CREATE POLICY "Agents can manage ec_abandoned_carts" ON ec_abandoned_carts
  FOR ALL USING (is_account_member(account_id, 'agent'))
  WITH CHECK (is_account_member(account_id, 'agent'));

-- 5. Encrypted WooCommerce Integration Config (server-side secrets)
CREATE TABLE IF NOT EXISTS ec_integration_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('woocommerce')),
  store_url TEXT NOT NULL,
  consumer_key_enc TEXT NOT NULL,
  consumer_secret_enc TEXT NOT NULL,
  webhook_secret_enc TEXT NOT NULL,
  sync_options JSONB NOT NULL DEFAULT '{"customers":true,"products":true,"orders":true,"inventory":true}'::jsonb,
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  last_tested_at TIMESTAMPTZ,
  last_test_status TEXT,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(account_id, provider)
);

ALTER TABLE ec_integration_configs ENABLE ROW LEVEL SECURITY;
-- Admin-only access; browser clients should use /api/woocommerce/config
-- which strips encrypted secrets before returning JSON.
DROP POLICY IF EXISTS "Admins can manage ec_integration_configs" ON ec_integration_configs;
CREATE POLICY "Admins can manage ec_integration_configs" ON ec_integration_configs
  FOR ALL USING (is_account_member(account_id, 'admin'))
  WITH CHECK (is_account_member(account_id, 'admin'));

-- 6. Webhook event log with idempotent duplicate protection
CREATE TABLE IF NOT EXISTS ec_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('woocommerce', 'whatsapp')),
  event_id TEXT NOT NULL,
  topic TEXT NOT NULL,
  signature_verified BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'received'
    CHECK (status IN ('received', 'processed', 'ignored_duplicate', 'failed')),
  retry_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  payload_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  UNIQUE(account_id, source, event_id)
);

CREATE INDEX IF NOT EXISTS idx_ec_webhook_events_account_time
  ON ec_webhook_events(account_id, received_at DESC);

ALTER TABLE ec_webhook_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read ec_webhook_events" ON ec_webhook_events;
CREATE POLICY "Admins can read ec_webhook_events" ON ec_webhook_events
  FOR SELECT USING (is_account_member(account_id, 'admin'));

-- 7. Integration sync logs
CREATE TABLE IF NOT EXISTS ec_sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'woocommerce',
  entity TEXT NOT NULL CHECK (entity IN ('customers', 'products', 'orders', 'inventory', 'payments')),
  direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound', 'test')),
  status TEXT NOT NULL CHECK (status IN ('success', 'warning', 'failed')),
  records_processed INTEGER NOT NULL DEFAULT 0,
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ec_sync_logs_account_time
  ON ec_sync_logs(account_id, created_at DESC);

ALTER TABLE ec_sync_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read ec_sync_logs" ON ec_sync_logs;
CREATE POLICY "Admins can read ec_sync_logs" ON ec_sync_logs
  FOR SELECT USING (is_account_member(account_id, 'admin'));

-- 8. Security & operational audit logs
CREATE TABLE IF NOT EXISTS ec_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  actor_user_id UUID,
  actor_label TEXT,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ec_audit_logs_account_time
  ON ec_audit_logs(account_id, created_at DESC);

ALTER TABLE ec_audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read ec_audit_logs" ON ec_audit_logs;
CREATE POLICY "Admins can read ec_audit_logs" ON ec_audit_logs
  FOR SELECT USING (is_account_member(account_id, 'admin'));

-- 9. updated_at triggers
DROP TRIGGER IF EXISTS set_updated_at ON ec_products;
DROP TRIGGER IF EXISTS set_updated_at ON ec_orders;
DROP TRIGGER IF EXISTS set_updated_at ON ec_abandoned_carts;
DROP TRIGGER IF EXISTS set_updated_at ON ec_integration_configs;

CREATE TRIGGER set_updated_at BEFORE UPDATE ON ec_products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON ec_orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON ec_abandoned_carts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON ec_integration_configs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 10. Extend redeem_invitation data guard to protect all ec_* tables
--     before deleting a solo user's old account.
CREATE OR REPLACE FUNCTION public.redeem_invitation(
  p_token_hash TEXT
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_inv account_invitations%ROWTYPE;
  v_old_account_id UUID;
  v_old_account_owner UUID;
  v_has_other_members BOOLEAN;
  v_has_data BOOLEAN;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_inv
  FROM account_invitations
  WHERE token_hash = p_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found' USING ERRCODE = '22023';
  END IF;
  IF v_inv.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Invitation has already been redeemed'
      USING ERRCODE = '22023';
  END IF;
  IF v_inv.expires_at <= NOW() THEN
    RAISE EXCEPTION 'Invitation has expired' USING ERRCODE = '22023';
  END IF;

  SELECT p.account_id, a.owner_user_id
  INTO v_old_account_id, v_old_account_owner
  FROM profiles p
  JOIN accounts a ON a.id = p.account_id
  WHERE p.user_id = v_caller_id
  FOR UPDATE OF p, a;

  IF v_old_account_id IS NULL THEN
    RAISE EXCEPTION 'Caller has no profile' USING ERRCODE = '42501';
  END IF;

  IF v_old_account_id = v_inv.account_id THEN
    RAISE EXCEPTION 'You are already a member of this account'
      USING ERRCODE = '23505';
  END IF;

  IF v_old_account_owner <> v_caller_id THEN
    RAISE EXCEPTION 'You are already in a shared account; sign up with a different email to join this one'
      USING ERRCODE = '23505';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE account_id = v_old_account_id
      AND user_id <> v_caller_id
  ) INTO v_has_other_members;

  IF v_has_other_members THEN
    RAISE EXCEPTION 'Your account has other members; remove them or transfer ownership before joining another account'
      USING ERRCODE = '23505';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM contacts WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM conversations WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM broadcasts WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM automations WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM automation_logs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM automation_pending_executions WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM flows WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM flow_runs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM pipelines WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM deals WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM message_templates WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM tags WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM custom_fields WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM contact_notes WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM whatsapp_config WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM api_keys WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM webhook_endpoints WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM quick_replies WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM notifications WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ai_configs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ai_knowledge_documents WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ai_knowledge_chunks WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ai_usage_log WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_products WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_orders WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_abandoned_carts WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_integration_configs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_webhook_events WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_sync_logs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_audit_logs WHERE account_id = v_old_account_id
    LIMIT 1
  ) INTO v_has_data;

  IF v_has_data THEN
    RAISE EXCEPTION 'Your account already contains data; sign up with a different email to join this one'
      USING ERRCODE = '23505';
  END IF;

  UPDATE profiles
  SET account_id = v_inv.account_id,
      account_role = v_inv.role
  WHERE user_id = v_caller_id;

  UPDATE account_invitations
  SET accepted_at = NOW(),
      accepted_by_user_id = v_caller_id
  WHERE id = v_inv.id;

  DELETE FROM accounts WHERE id = v_old_account_id;

  RETURN v_inv.account_id;
END;
$$;

ALTER FUNCTION public.redeem_invitation(TEXT) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.redeem_invitation(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_invitation(TEXT) TO authenticated;
