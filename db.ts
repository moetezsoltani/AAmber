import pg from 'pg';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { createClient, type Client } from '@libsql/client';
import {
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS,
  INITIAL_ORDERS
} from './src/data/initialData.js';

dotenv.config();

const { Pool } = pg;

export type DbEngine = 'turso' | 'postgres';

const databaseUrl = process.env.DATABASE_URL;
const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoToken = process.env.TURSO_AUTH_TOKEN;

// Serverless (Netlify/Lambda) functions have a ~10s budget and many short-lived instances:
// use a tiny pool and fail fast instead of hogging pooler slots and blowing the timeout.
const isServerless = !!(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT);

export let pool: pg.Pool | null = null;
let turso: Client | null = null;
let pgProvider = 'Postgres';

export let isDbConnected = false;
export let dbStatusLog = 'Not connected to Database';

// ---------------- Engine clients ----------------

if (databaseUrl) {
  try {
    // Managed Postgres providers (Neon, Supabase, RDS, Render, Railway…) require TLS.
    const needsSsl = /neon|supabase|pooler\.|amazonaws|render\.com|railway|sslmode=require|sslmode=verify/i.test(databaseUrl)
      || process.env.NODE_ENV === 'production';
    pgProvider = /supabase/i.test(databaseUrl) ? 'Supabase'
      : /neon/i.test(databaseUrl) ? 'Neon'
      : 'Postgres';
    pool = new Pool({
      connectionString: databaseUrl,
      ssl: needsSsl ? { rejectUnauthorized: false } : false,
      max: isServerless ? 2 : 10,
      // Keep idle connections around longer so routine requests reuse a live socket.
      idleTimeoutMillis: isServerless ? 30000 : 300000,
      // Managed/serverless instances can be slow to (re)connect; allow headroom and keep sockets warm.
      connectionTimeoutMillis: isServerless ? 8000 : 20000,
      keepAlive: true,
    });
    // Don't let an unexpected idle-client error crash the process.
    pool.on('error', (err) => console.error(`[${pgProvider} DB] Idle client error:`, err.message));
    console.log(`[${pgProvider} DB] Postgres client ready.`);
  } catch (err: any) {
    console.error('Postgres connection failed to initialize:', err);
  }
}

if (tursoUrl) {
  try {
    turso = createClient({
      url: tursoUrl,
      authToken: tursoToken || undefined,
      intMode: 'number',
    });
    console.log(`[Turso DB] libSQL client ready (${tursoUrl.startsWith('file:') ? 'embedded local file' : 'remote edge database'}).`);
  } catch (err: any) {
    console.error('Turso connection failed to initialize:', err);
    turso = null;
  }
}

// ---------------- Active engine selection ----------------
// Priority: DB_ENGINE env (serverless-friendly) > saved admin preference > Turso (primary) > Postgres.

const PREF_FILE = path.join(process.cwd(), '.db-engine');

function readSavedPref(): DbEngine | null {
  try {
    const v = fs.readFileSync(PREF_FILE, 'utf8').trim();
    return v === 'turso' || v === 'postgres' ? v : null;
  } catch {
    return null;
  }
}

let activeEngine: DbEngine = (() => {
  const env = String(process.env.DB_ENGINE || '').toLowerCase();
  if (env === 'turso' && turso) return 'turso';
  if (env === 'postgres' && pool) return 'postgres';
  const pref = readSavedPref();
  if (pref === 'turso' && turso) return 'turso';
  if (pref === 'postgres' && pool) return 'postgres';
  if (turso) return 'turso'; // Turso is the primary engine when configured
  return 'postgres';
})();

function refreshStatus() {
  isDbConnected = activeEngine === 'turso' ? !!turso : !!pool;
  dbStatusLog = !isDbConnected
    ? '[DB] Mode: Offline In-Memory Fallback.'
    : activeEngine === 'turso'
      ? `[Turso DB] Active engine: Turso (${tursoUrl && tursoUrl.startsWith('file:') ? 'local file' : 'remote'}).`
      : `[${pgProvider} DB] Active engine: Postgres.`;
  console.log(dbStatusLog);
}
refreshStatus();

export function getEngineInfo() {
  return {
    active: activeEngine,
    connected: isDbConnected,
    available: {
      turso: !!turso,
      postgres: !!pool,
    },
    detail: {
      turso: turso ? (tursoUrl!.startsWith('file:') ? 'Local libSQL file' : 'Turso remote') : 'Not configured (set TURSO_DATABASE_URL)',
      postgres: pool ? pgProvider : 'Not configured (set DATABASE_URL)',
    },
    status: dbStatusLog,
  };
}

export async function setEngine(engine: DbEngine) {
  if (engine === 'turso' && !turso) throw new Error('Turso is not configured. Set TURSO_DATABASE_URL (and TURSO_AUTH_TOKEN for remote).');
  if (engine === 'postgres' && !pool) throw new Error('Postgres is not configured. Set DATABASE_URL.');
  activeEngine = engine;
  refreshStatus();
  // Persist the admin's choice (best-effort: the file is ephemeral on serverless — use DB_ENGINE env there).
  try { fs.writeFileSync(PREF_FILE, engine); } catch {}
  await initSchema(engine);
}

// ---------------- Postgres -> SQLite translation ----------------

function toSqliteParam(v: any): any {
  if (v === undefined) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v instanceof Date) return v.toISOString();
  if (v !== null && typeof v === 'object') return JSON.stringify(v);
  return v;
}

function pgToSqlite(text: string, params: any[] = []): { sql: string; args: any[] } {
  const args: any[] = [];
  let sql = text.replace(/\$(\d+)/g, (_m, n) => {
    args.push(toSqliteParam(params[Number(n) - 1]));
    return '?';
  });
  sql = sql
    .replace(/\bNOW\(\)/gi, "datetime('now')")
    .replace(/\bGREATEST\(/gi, 'MAX(')
    .replace(/\bILIKE\b/gi, 'LIKE')
    // pg callers read `rows[0].count` from bare COUNT(*); SQLite names that column "COUNT(*)".
    .replace(/COUNT\(\*\)\s+FROM/gi, 'COUNT(*) AS count FROM')
    .replace(/\bTRUE\b/g, '1')
    .replace(/\bFALSE\b/g, '0');
  return { sql, args };
}

// SQLite stores JSON/arrays as TEXT and booleans as 0/1 — normalize rows back to
// the JS shapes the rest of the codebase expects (same as node-postgres returns).
function fromSqliteRow(columns: string[], row: any): any {
  const out: any = {};
  columns.forEach((c, i) => {
    let v = row[i];
    if (typeof v === 'string') {
      if (v === 'null') v = null;
      else if (v.startsWith('{') || v.startsWith('[')) {
        try { v = JSON.parse(v); } catch { /* keep as string */ }
      }
    }
    if ((c.startsWith('is_') || c === 'stock_applied') && (v === 0 || v === 1)) v = v === 1;
    out[c] = v;
  });
  return out;
}

// ---------------- Query API ----------------

async function queryEngine(engine: DbEngine, text: string, params?: any[]): Promise<{ rows: any[] }> {
  // Retry transient connection errors (cold starts / idle drops) with backoff.
  let lastErr: any;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      if (engine === 'turso') {
        if (!turso) throw new Error('Turso not configured');
        const { sql, args } = pgToSqlite(text, params || []);
        const rs = await turso.execute({ sql, args });
        const cols = rs.columns as string[];
        return { rows: rs.rows.map((r: any) => fromSqliteRow(cols, r)) };
      }
      if (!pool) throw new Error('Postgres not configured');
      return await pool.query(text, params);
    } catch (err: any) {
      lastErr = err;
      const msg = String(err?.message || '');
      const retryable = /timeout|terminated|ECONNRESET|ECONNREFUSED|socket|fetch failed/i.test(msg);
      if (!retryable || attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
  throw lastErr;
}

export async function query(text: string, params?: any[]) {
  if (!isDbConnected) throw new Error('Database not connected');
  return queryEngine(activeEngine, text, params);
}

// ---------------- Schema ----------------

// `force` runs the full DDL/migrations (dev server boot). Without it (serverless cold
// start), a single cheap probe skips everything when the schema is already in place.
export async function initializeDatabase(force = false) {
  if (!isDbConnected) return;

  if (!force) {
    try {
      await query('SELECT id FROM site_settings LIMIT 1');
      console.log('[DB] Schema already present — skipping initialization.');
      return;
    } catch {
      // Table missing — fall through to the full initialization below.
    }
  }

  await initSchema(activeEngine);
}

async function initSchema(engine: DbEngine) {
  try {
    console.log(`[DB] Checking and initializing ${engine} schema...`);
    if (engine === 'postgres') {
      await initPostgresSchema();
    } else {
      await initSqliteSchema();
    }
    await seedDefaults(engine);
    console.log(`[DB] ${engine} schema verification and seeding completed.`);
  } catch (err) {
    console.error('[DB] Schema Setup Error:', err);
    dbStatusLog = `[DB] Schema Error: ${err}`;
  }
}

async function initPostgresSchema() {
  const q = (t: string) => queryEngine('postgres', t);
  await q(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      price DOUBLE PRECISION NOT NULL,
      old_price DOUBLE PRECISION,
      rating DOUBLE PRECISION NOT NULL DEFAULT 5.0,
      reviews_count INTEGER NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      images TEXT[] NOT NULL DEFAULT '{}',
      specifications JSONB NOT NULL DEFAULT '{}',
      delivery_estimate TEXT NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      weight TEXT NOT NULL,
      warranty TEXT NOT NULL,
      barcode TEXT NOT NULL UNIQUE,
      is_featured BOOLEAN DEFAULT FALSE,
      is_back_in_stock BOOLEAN DEFAULT FALSE,
      is_discounted BOOLEAN DEFAULT FALSE
    );
  `);
  await q(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      address JSONB,
      total_spent DOUBLE PRECISION NOT NULL DEFAULT 0.0,
      order_count INTEGER NOT NULL DEFAULT 0,
      last_login TEXT NOT NULL,
      favorite_products TEXT[] NOT NULL DEFAULT '{}',
      reward_points INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      password TEXT DEFAULT '123456'
    );
  `);
  await q(`ALTER TABLE customers ADD COLUMN IF NOT EXISTS password TEXT DEFAULT '123456';`);
  await q(`ALTER TABLE customers ADD COLUMN IF NOT EXISTS is_guest BOOLEAN DEFAULT FALSE;`);
  await q(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      address JSONB NOT NULL,
      gps JSONB,
      items JSONB NOT NULL,
      subtotal DOUBLE PRECISION NOT NULL,
      shipping_fee DOUBLE PRECISION NOT NULL,
      discount DOUBLE PRECISION NOT NULL,
      tax DOUBLE PRECISION NOT NULL,
      total DOUBLE PRECISION NOT NULL,
      coupon_code TEXT,
      status TEXT NOT NULL,
      tracking_timeline JSONB NOT NULL DEFAULT '[]',
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      notes TEXT,
      payment_method TEXT NOT NULL
    );
  `);
  await q(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS stock_applied BOOLEAN DEFAULT FALSE;`);
  await q(`
    CREATE TABLE IF NOT EXISTS coupons (
      code TEXT PRIMARY KEY,
      discount_type TEXT NOT NULL,
      discount_value DOUBLE PRECISION NOT NULL,
      min_purchase DOUBLE PRECISION NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE
    );
  `);
  await q(`
    CREATE TABLE IF NOT EXISTS site_settings (
      id INTEGER PRIMARY KEY,
      settings JSONB NOT NULL
    );
  `);
}

async function initSqliteSchema() {
  const q = (t: string) => queryEngine('turso', t);
  const tryQ = async (t: string) => { try { await queryEngine('turso', t); } catch { /* column already exists */ } };
  await q(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      old_price REAL,
      rating REAL NOT NULL DEFAULT 5.0,
      reviews_count INTEGER NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      images TEXT NOT NULL DEFAULT '[]',
      specifications TEXT NOT NULL DEFAULT '{}',
      delivery_estimate TEXT NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      weight TEXT NOT NULL,
      warranty TEXT NOT NULL,
      barcode TEXT NOT NULL UNIQUE,
      is_featured INTEGER DEFAULT 0,
      is_back_in_stock INTEGER DEFAULT 0,
      is_discounted INTEGER DEFAULT 0
    );
  `);
  await q(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      address TEXT,
      total_spent REAL NOT NULL DEFAULT 0.0,
      order_count INTEGER NOT NULL DEFAULT 0,
      last_login TEXT NOT NULL,
      favorite_products TEXT NOT NULL DEFAULT '[]',
      reward_points INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      password TEXT DEFAULT '123456',
      is_guest INTEGER DEFAULT 0
    );
  `);
  await tryQ(`ALTER TABLE customers ADD COLUMN password TEXT DEFAULT '123456'`);
  await tryQ(`ALTER TABLE customers ADD COLUMN is_guest INTEGER DEFAULT 0`);
  await q(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      address TEXT NOT NULL,
      gps TEXT,
      items TEXT NOT NULL,
      subtotal REAL NOT NULL,
      shipping_fee REAL NOT NULL,
      discount REAL NOT NULL,
      tax REAL NOT NULL,
      total REAL NOT NULL,
      coupon_code TEXT,
      status TEXT NOT NULL,
      tracking_timeline TEXT NOT NULL DEFAULT '[]',
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      notes TEXT,
      payment_method TEXT NOT NULL,
      stock_applied INTEGER DEFAULT 0
    );
  `);
  await tryQ(`ALTER TABLE orders ADD COLUMN stock_applied INTEGER DEFAULT 0`);
  await q(`
    CREATE TABLE IF NOT EXISTS coupons (
      code TEXT PRIMARY KEY,
      discount_type TEXT NOT NULL,
      discount_value REAL NOT NULL,
      min_purchase REAL NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );
  `);
  await q(`
    CREATE TABLE IF NOT EXISTS site_settings (
      id INTEGER PRIMARY KEY,
      settings TEXT NOT NULL
    );
  `);
}

async function seedDefaults(engine: DbEngine) {
  const q = (t: string, p?: any[]) => queryEngine(engine, t, p);

  // Seed Products if table is empty
  const prodCheck = await q('SELECT COUNT(*) FROM products');
  if (parseInt(prodCheck.rows[0].count) === 0 && INITIAL_PRODUCTS.length > 0) {
    console.log('[DB] Seeding initial products...');
    for (const p of INITIAL_PRODUCTS) {
      await q(`
        INSERT INTO products (
          id, name, brand, category, description, price, old_price, rating, reviews_count, stock,
          images, specifications, delivery_estimate, sku, weight, warranty, barcode,
          is_featured, is_back_in_stock, is_discounted
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      `, [
        p.id, p.name, p.brand, p.category, p.description, p.price, p.oldPrice || null, p.rating, p.reviewsCount, p.stock,
        p.images, JSON.stringify(p.specifications), p.deliveryEstimate, p.sku, p.weight, p.warranty, p.barcode,
        p.isFeatured || false, p.isBackInStock || false, p.isDiscounted || false
      ]);
    }
  }

  // Seed Customers
  for (const c of INITIAL_CUSTOMERS) {
    await q(`
      INSERT INTO customers (
        id, name, email, phone, address, total_spent, order_count, last_login, favorite_products, reward_points, status, password
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      ON CONFLICT (id) DO NOTHING
    `, [
      c.id, c.name, c.email, c.phone, JSON.stringify(c.address || null), c.totalSpent, c.orderCount, c.lastLogin,
      c.favoriteProducts, c.rewardPoints, c.status, c.password || '123456'
    ]);
  }

  // Seed Orders if empty
  const orderCheck = await q('SELECT COUNT(*) FROM orders');
  if (parseInt(orderCheck.rows[0].count) === 0 && INITIAL_ORDERS.length > 0) {
    console.log('[DB] Seeding initial orders...');
    for (const o of INITIAL_ORDERS) {
      await q(`
        INSERT INTO orders (
          id, customer_id, customer_name, customer_email, customer_phone, address, gps, items,
          subtotal, shipping_fee, discount, tax, total, coupon_code, status, tracking_timeline, date, time, notes, payment_method
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      `, [
        o.id, o.customerId, o.customerName, o.customerEmail, o.customerPhone, JSON.stringify(o.address),
        JSON.stringify(o.gps || null), JSON.stringify(o.items), o.subtotal, o.shippingFee, o.discount, o.tax, o.total,
        o.couponCode || null, o.status, JSON.stringify(o.trackingTimeline), o.date, o.time, o.notes || null, o.paymentMethod
      ]);
    }
  }

  // Seed default Site Settings if empty
  const settingsCheck = await q('SELECT COUNT(*) FROM site_settings');
  if (parseInt(settingsCheck.rows[0].count) === 0) {
    console.log('[DB] Seeding default site settings...');
    const defaultSettings = {
      heroShow: true,
      heroBadge: 'Everything Your Needs',
      heroTitle: 'Upgrade Your Tech Setup',
      heroSubtitle: 'Discover premium PC accessories, high-performance gaming gear, ultrafast enterprise network devices, smart cameras, and premium electronics. Curated for professionals, gamers, and developers.',
      categoriesShow: true,
      categoriesTitle: 'Explore Tech Categories',
      categoriesSubtitle: 'Select a category to view high-performance parts and hardware matches.',
      categoriesList: [
        { name: 'PC Components', iconName: 'Cpu', color: 'from-blue-600 to-indigo-500' },
        { name: 'Keyboards', iconName: 'Keyboard', color: 'from-purple-600 to-pink-500' },
        { name: 'Mouse', iconName: 'MousePointer', color: 'from-emerald-600 to-teal-500' },
        { name: 'Headsets', iconName: 'Headphones', color: 'from-orange-600 to-amber-500' },
        { name: 'SSD', iconName: 'HardDrive', color: 'from-cyan-600 to-blue-500' },
        { name: 'Networking', iconName: 'Wifi', color: 'from-red-600 to-rose-500' },
        { name: 'Gaming', iconName: 'Gamepad2', color: 'from-blue-600 to-cyan-500' },
        { name: 'Cameras', iconName: 'Camera', color: 'from-fuchsia-600 to-purple-500' },
        { name: 'Power', iconName: 'BatteryCharging', color: 'from-yellow-500 to-orange-500' },
        { name: 'Phone Accessories', iconName: 'Smartphone', color: 'from-lime-600 to-emerald-500' },
        { name: 'Printers', iconName: 'Printer', color: 'from-pink-600 to-rose-500' }
      ],
      catalogShow: true,
      catalogTitle: 'Filtered matches',
      catalogSubtitle: 'Try widening search or clearing criteria filters.',
      defaultShippingFee: 15.00,
      freeShippingThreshold: 150,
      taxRate: 19
    };
    await q('INSERT INTO site_settings (id, settings) VALUES (1, $1)', [JSON.stringify(defaultSettings)]);
  }
}

// ---------------- Cross-engine data migration ----------------

const TABLE_COLUMNS: Record<string, string[]> = {
  products: ['id', 'name', 'brand', 'category', 'description', 'price', 'old_price', 'rating', 'reviews_count', 'stock', 'images', 'specifications', 'delivery_estimate', 'sku', 'weight', 'warranty', 'barcode', 'is_featured', 'is_back_in_stock', 'is_discounted'],
  customers: ['id', 'name', 'email', 'phone', 'address', 'total_spent', 'order_count', 'last_login', 'favorite_products', 'reward_points', 'status', 'password', 'is_guest'],
  orders: ['id', 'customer_id', 'customer_name', 'customer_email', 'customer_phone', 'address', 'gps', 'items', 'subtotal', 'shipping_fee', 'discount', 'tax', 'total', 'coupon_code', 'status', 'tracking_timeline', 'date', 'time', 'notes', 'payment_method', 'stock_applied'],
  coupons: ['code', 'discount_type', 'discount_value', 'min_purchase', 'is_active'],
  site_settings: ['id', 'settings'],
};

// Column types that need special handling when writing INTO Postgres
// (node-postgres turns JS arrays into Postgres arrays, so JSONB values must be pre-stringified).
const PG_JSONB_COLS: Record<string, string[]> = {
  products: ['specifications'],
  customers: ['address'],
  orders: ['address', 'gps', 'items', 'tracking_timeline'],
  site_settings: ['settings'],
};
const PG_ARRAY_COLS: Record<string, string[]> = {
  products: ['images'],
  customers: ['favorite_products'],
};

// Copies ALL data from one engine to the other (target tables are replaced).
export async function migrateData(from: DbEngine, to: DbEngine): Promise<Record<string, number>> {
  if (from === to) throw new Error('Source and target engines are identical.');
  if ((from === 'turso' || to === 'turso') && !turso) throw new Error('Turso is not configured.');
  if ((from === 'postgres' || to === 'postgres') && !pool) throw new Error('Postgres is not configured.');

  // Make sure the target schema exists before copying.
  if (to === 'postgres') await initPostgresSchema(); else await initSqliteSchema();

  const report: Record<string, number> = {};
  for (const [table, cols] of Object.entries(TABLE_COLUMNS)) {
    const src = await queryEngine(from, `SELECT * FROM ${table}`);
    await queryEngine(to, `DELETE FROM ${table}`);
    for (const row of src.rows) {
      const vals = cols.map((c) => {
        let v = (row as any)[c];
        if (v === undefined) v = null;
        if (to === 'postgres' && v !== null) {
          if ((PG_JSONB_COLS[table] || []).includes(c)) return typeof v === 'string' ? v : JSON.stringify(v);
          if ((PG_ARRAY_COLS[table] || []).includes(c)) return Array.isArray(v) ? v : [];
        }
        return v;
      });
      const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
      await queryEngine(to, `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`, vals);
    }
    report[table] = src.rows.length;
  }
  console.log(`[DB] Migration ${from} -> ${to} complete:`, JSON.stringify(report));
  return report;
}
