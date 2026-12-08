CREATE TABLE IF NOT EXISTS orders (
  order_number TEXT PRIMARY KEY,
  payment_reference TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address JSONB NOT NULL,
  lines JSONB NOT NULL,
  subtotal_kobo BIGINT NOT NULL CHECK (subtotal_kobo >= 0),
  delivery_fee_kobo BIGINT NOT NULL CHECK (delivery_fee_kobo >= 0),
  total_kobo BIGINT NOT NULL CHECK (total_kobo >= 0),
  status TEXT NOT NULL CHECK (status IN ('pending_payment', 'confirmed', 'processing', 'shipped', 'delivered', 'payment_failed')),
  tracking_number TEXT,
  tracking_url TEXT,
  admin_note TEXT,
  policy_accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS tracking_number TEXT,
  ADD COLUMN IF NOT EXISTS tracking_url TEXT,
  ADD COLUMN IF NOT EXISTS admin_note TEXT,
  ADD COLUMN IF NOT EXISTS policy_accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders
  ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending_payment', 'confirmed', 'processing', 'shipped', 'delivered', 'payment_failed'));

CREATE INDEX IF NOT EXISTS orders_email_created_at_idx
  ON orders (LOWER(email), created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_created_at_idx
  ON orders (status, created_at DESC);

CREATE TABLE IF NOT EXISTS catalog_products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  sku TEXT NOT NULL UNIQUE,
  drop_number INTEGER NOT NULL CHECK (drop_number > 0),
  drop_name TEXT NOT NULL,
  category TEXT NOT NULL,
  price_kobo BIGINT NOT NULL CHECK (price_kobo >= 0),
  description TEXT NOT NULL,
  fit TEXT NOT NULL,
  material TEXT NOT NULL,
  image_urls JSONB NOT NULL,
  stock_by_size JSONB NOT NULL,
  show_in_home_orbit BOOLEAN NOT NULL DEFAULT FALSE,
  show_in_home_arrivals BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'catalog_products'
      AND column_name = 'show_in_home_orbit'
  ) THEN
    ALTER TABLE catalog_products
      ADD COLUMN show_in_home_orbit BOOLEAN NOT NULL DEFAULT FALSE;

    WITH ranked_products AS (
      SELECT id, row_number() OVER (ORDER BY drop_number DESC, name ASC) AS home_rank
      FROM catalog_products
      WHERE active = TRUE
    )
    UPDATE catalog_products AS product
    SET show_in_home_orbit = TRUE
    FROM ranked_products
    WHERE product.id = ranked_products.id
      AND ranked_products.home_rank <= 4;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'catalog_products'
      AND column_name = 'show_in_home_arrivals'
  ) THEN
    ALTER TABLE catalog_products
      ADD COLUMN show_in_home_arrivals BOOLEAN NOT NULL DEFAULT FALSE;

    WITH ranked_products AS (
      SELECT id, row_number() OVER (ORDER BY drop_number DESC, name ASC) AS home_rank
      FROM catalog_products
      WHERE active = TRUE
    )
    UPDATE catalog_products AS product
    SET show_in_home_arrivals = TRUE
    FROM ranked_products
    WHERE product.id = ranked_products.id
      AND ranked_products.home_rank <= 4;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS catalog_products_active_idx
  ON catalog_products (active, drop_number, name);

CREATE TABLE IF NOT EXISTS customers (
  email TEXT PRIMARY KEY,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT;

INSERT INTO customers (email, full_name, phone)
SELECT DISTINCT ON (LOWER(email))
  LOWER(email), full_name, phone
FROM orders
ORDER BY LOWER(email), created_at DESC
ON CONFLICT (email) DO NOTHING;

CREATE TABLE IF NOT EXISTS auth_challenges (
  email TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  last_sent_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS customer_sessions (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL REFERENCES customers(email) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS customer_sessions_email_idx
  ON customer_sessions (email);

CREATE TABLE IF NOT EXISTS order_status_events (
  id BIGSERIAL PRIMARY KEY,
  order_number TEXT NOT NULL REFERENCES orders(order_number) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  note TEXT,
  changed_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS order_status_events_order_created_idx
  ON order_status_events (order_number, created_at);

CREATE TABLE IF NOT EXISTS store_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT
);

INSERT INTO store_settings (setting_key, setting_value)
VALUES
  ('store_profile', '{"name":"SWAG","logoUrl":"","brandStory":"","supportEmail":"","whatsappNumber":""}'::JSONB),
  ('delivery_fees', '{"lagosNgn":2500,"otherNgn":4500,"approved":false}'::JSONB),
  ('store_policies', '{"shippingReturns":"","privacy":"","terms":"","approved":false}'::JSONB)
ON CONFLICT (setting_key) DO NOTHING;

UPDATE store_settings
SET setting_value =
  '{"logoUrl":"","brandStory":"","supportEmail":"","whatsappNumber":""}'::JSONB ||
  setting_value
WHERE setting_key = 'store_profile';

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('pending', 'active', 'unsubscribed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE newsletter_subscribers
  DROP CONSTRAINT IF EXISTS newsletter_subscribers_status_check;
ALTER TABLE newsletter_subscribers
  ADD CONSTRAINT newsletter_subscribers_status_check
  CHECK (status IN ('pending', 'active', 'unsubscribed'));

CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS admin_users (
  email TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('superadmin', 'admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  invited_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_invites (
  email TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  code_hash TEXT NOT NULL,
  invited_by TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS admin_invites_expiry_idx
  ON admin_invites (expires_at);

CREATE TABLE IF NOT EXISTS store_banners (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  link_url TEXT NOT NULL,
  link_label TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS store_banners_publish_idx
  ON store_banners (status, starts_at, ends_at, updated_at DESC);

CREATE TABLE IF NOT EXISTS customer_addresses (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL REFERENCES customers(email) ON DELETE CASCADE,
  label TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  state TEXT NOT NULL,
  city TEXT NOT NULL,
  address_line TEXT NOT NULL,
  postal_code TEXT NOT NULL DEFAULT '',
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS customer_addresses_email_idx
  ON customer_addresses (email, is_default DESC, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS customer_addresses_single_default_idx
  ON customer_addresses (email)
  WHERE is_default = TRUE;

CREATE TABLE IF NOT EXISTS customer_wishlist (
  email TEXT NOT NULL REFERENCES customers(email) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES catalog_products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (email, product_id)
);

CREATE TABLE IF NOT EXISTS order_refunds (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE REFERENCES orders(order_number),
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  status TEXT NOT NULL CHECK (
    status IN ('requesting', 'pending', 'processed', 'failed', 'needs_review')
  ),
  reason TEXT NOT NULL,
  provider_refund_id TEXT,
  requested_by TEXT NOT NULL,
  provider_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);
