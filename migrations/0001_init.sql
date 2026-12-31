CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  items_json TEXT NOT NULL,
  total_cones INTEGER NOT NULL,
  total_dollars REAL NOT NULL,
  coupon_code TEXT,
  card_display TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);

CREATE TABLE IF NOT EXISTS coupons (
  code TEXT PRIMARY KEY,
  price_per_snowcone REAL NOT NULL,
  updated_at TEXT NOT NULL
);
