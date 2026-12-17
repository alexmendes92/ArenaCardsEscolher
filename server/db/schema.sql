PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS price_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  edition TEXT NOT NULL,
  collection TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),
  compare_at_cents INTEGER CHECK (compare_at_cents IS NULL OR compare_at_cents > price_cents),
  cost_cents INTEGER CHECK (cost_cents IS NULL OR cost_cents >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS catalog_items (
  id TEXT PRIMARY KEY,
  edition TEXT NOT NULL,
  collection TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('sticker', 'legend', 'album_empty', 'album_complete', 'kit', 'pack', 'box')),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  team_code TEXT NOT NULL,
  team_name TEXT NOT NULL,
  rarity TEXT,
  is_foil INTEGER NOT NULL DEFAULT 0 CHECK (is_foil IN (0, 1)),
  rule_id INTEGER NOT NULL REFERENCES price_rules(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  override_price_cents INTEGER CHECK (override_price_cents IS NULL OR override_price_cents > 0),
  override_compare_at_cents INTEGER CHECK (override_compare_at_cents IS NULL OR override_compare_at_cents > 0),
  override_cost_cents INTEGER CHECK (override_cost_cents IS NULL OR override_cost_cents >= 0),
  pricing_status TEXT NOT NULL DEFAULT 'priced' CHECK (pricing_status IN ('priced', 'quote_only')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_catalog_items_edition_collection
  ON catalog_items (edition, collection, team_code);

CREATE INDEX IF NOT EXISTS idx_catalog_items_rule_id
  ON catalog_items (rule_id);

CREATE INDEX IF NOT EXISTS idx_catalog_items_code
  ON catalog_items (code);

CREATE TABLE IF NOT EXISTS price_change_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_type TEXT NOT NULL CHECK (target_type IN ('rule', 'item', 'setting', 'csv_import', 'seed')),
  target_id TEXT NOT NULL,
  old_json TEXT,
  new_json TEXT,
  reason TEXT NOT NULL DEFAULT '',
  actor TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_price_change_log_created_at
  ON price_change_log (created_at DESC, id DESC);
