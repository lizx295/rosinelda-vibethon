-- Esquema de La Rosinelda · Turso (libSQL / SQLite)
-- Todo el dinero se guarda en centavos (INTEGER). Las cantidades de insumos se guardan
-- en su unidad mínima (g, ml o unidad) también como enteros.

PRAGMA foreign_keys = ON;

-- Parámetros configurables: IVA, datos del local, numeración de facturas.
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin', 'cajero')),
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL UNIQUE,
  slug       TEXT NOT NULL UNIQUE,
  kind       TEXT NOT NULL CHECK (kind IN ('sabor', 'cono', 'copa', 'topping', 'bebida', 'cafeteria', 'paleta')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  active     INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS products (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  image_url   TEXT,
  video_url   TEXT,
  color       TEXT,                       -- color de acento para sabores (ilustración)
  active      INTEGER NOT NULL DEFAULT 1,
  featured    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);

-- Insumos (materia prima)
CREATE TABLE IF NOT EXISTS supplies (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL UNIQUE,
  unit       TEXT NOT NULL CHECK (unit IN ('g', 'ml', 'u')),
  stock      INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  min_stock  INTEGER NOT NULL DEFAULT 0 CHECK (min_stock >= 0),
  cost_cents INTEGER NOT NULL DEFAULT 0,  -- costo de referencia por cada 1000 g/ml o por unidad
  active     INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Receta: qué insumos consume cada producto y en qué cantidad
CREATE TABLE IF NOT EXISTS recipe_items (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  supply_id  INTEGER NOT NULL REFERENCES supplies(id),
  quantity   INTEGER NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (product_id, supply_id)
);

CREATE TABLE IF NOT EXISTS customers (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  id_type    TEXT NOT NULL CHECK (id_type IN ('consumidor_final', 'cedula', 'ruc', 'pasaporte')),
  id_number  TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  email      TEXT,
  phone      TEXT,
  address    TEXT,
  points     INTEGER NOT NULL DEFAULT 0,  -- programa de puntos: 1 por compra, 10 = helado gratis
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Venta (pedido). Nace 'pendiente'; solo un pago aprobado la pasa a 'pagada'.
CREATE TABLE IF NOT EXISTS sales (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id      INTEGER NOT NULL REFERENCES customers(id),
  user_id          INTEGER NOT NULL REFERENCES users(id),
  status           TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'pagada', 'anulada', 'cancelada')),
  gross_cents      INTEGER NOT NULL,  -- suma de líneas antes de descuentos
  discount_cents   INTEGER NOT NULL DEFAULT 0,
  subtotal_cents   INTEGER NOT NULL,  -- base imponible
  iva_rate_bp      INTEGER NOT NULL,  -- tasa en puntos básicos: 1500 = 15 %
  iva_cents        INTEGER NOT NULL,
  total_cents      INTEGER NOT NULL,
  discount_note    TEXT,
  redeem_points    INTEGER NOT NULL DEFAULT 0,
  kitchen_status   TEXT CHECK (kitchen_status IN ('en_preparacion', 'listo', 'entregado')),
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at          TEXT
);
CREATE INDEX IF NOT EXISTS idx_sales_status_paid ON sales(status, paid_at);

CREATE TABLE IF NOT EXISTS sale_items (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id          INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id       INTEGER NOT NULL REFERENCES products(id),
  product_name     TEXT NOT NULL,      -- copia histórica
  unit_price_cents INTEGER NOT NULL,   -- precio vigente al momento de la venta
  quantity         INTEGER NOT NULL CHECK (quantity > 0),
  discount_cents   INTEGER NOT NULL DEFAULT 0,
  line_total_cents INTEGER NOT NULL,
  group_label      TEXT                -- p. ej. «Helado armado 1» del constructor
);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON sale_items(sale_id);

-- Cada intento de pago queda registrado con su estado
CREATE TABLE IF NOT EXISTS payments (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id        INTEGER NOT NULL REFERENCES sales(id),
  method         TEXT NOT NULL CHECK (method IN ('efectivo', 'tarjeta', 'transferencia')),
  status         TEXT NOT NULL CHECK (status IN ('aprobado', 'rechazado')),
  amount_cents   INTEGER NOT NULL,
  received_cents INTEGER,             -- efectivo entregado
  change_cents   INTEGER,             -- vuelto
  card_last4     TEXT,                -- nunca se guarda el número completo
  reference      TEXT,                -- número de transferencia o autorización
  message        TEXT,
  user_id        INTEGER REFERENCES users(id),
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_payments_sale ON payments(sale_id);
-- Una venta solo puede tener un pago aprobado
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_approved ON payments(sale_id) WHERE status = 'aprobado';

CREATE TABLE IF NOT EXISTS invoices (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  number            INTEGER NOT NULL UNIQUE,   -- secuencial, nunca se repite
  sale_id           INTEGER NOT NULL UNIQUE REFERENCES sales(id),
  payment_id        INTEGER NOT NULL REFERENCES payments(id),
  customer_id       INTEGER NOT NULL REFERENCES customers(id),
  customer_name     TEXT NOT NULL,
  customer_id_type  TEXT NOT NULL,
  customer_id_number TEXT NOT NULL,
  customer_address  TEXT,
  customer_email    TEXT,
  subtotal_cents    INTEGER NOT NULL,
  discount_cents    INTEGER NOT NULL,
  iva_rate_bp       INTEGER NOT NULL,
  iva_cents         INTEGER NOT NULL,
  total_cents       INTEGER NOT NULL,
  payment_method    TEXT NOT NULL,
  status            TEXT NOT NULL DEFAULT 'emitida' CHECK (status IN ('emitida', 'anulada')),
  void_reason       TEXT,
  voided_by         INTEGER REFERENCES users(id),
  voided_at         TEXT,
  issued_by         INTEGER REFERENCES users(id),
  created_at        TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Historial de movimientos de inventario (kardex)
CREATE TABLE IF NOT EXISTS inventory_movements (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  supply_id   INTEGER NOT NULL REFERENCES supplies(id),
  type        TEXT NOT NULL CHECK (type IN ('ingreso', 'venta', 'anulacion', 'ajuste')),
  quantity    INTEGER NOT NULL,        -- positivo entra, negativo sale
  stock_after INTEGER NOT NULL,
  sale_id     INTEGER REFERENCES sales(id),
  invoice_id  INTEGER REFERENCES invoices(id),
  note        TEXT,
  user_id     INTEGER REFERENCES users(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_movements_supply ON inventory_movements(supply_id, created_at);

CREATE TABLE IF NOT EXISTS promotions (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  title            TEXT NOT NULL,
  description      TEXT NOT NULL DEFAULT '',
  badge            TEXT,
  product_id       INTEGER REFERENCES products(id),
  discount_percent INTEGER NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 100),
  image_url        TEXT,
  starts_on        TEXT,
  ends_on          TEXT,
  active           INTEGER NOT NULL DEFAULT 1,
  created_at       TEXT NOT NULL DEFAULT (datetime('now'))
);
