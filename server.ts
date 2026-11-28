import express from 'express';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
// vite is imported dynamically below (dev only) to avoid bundling rollup platform binaries in production
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { isDbConnected, query, initializeDatabase, dbStatusLog, getEngineInfo, setEngine, migrateData } from './db.js';
import {
  INITIAL_PRODUCTS,
  INITIAL_ORDERS,
  INITIAL_CUSTOMERS,
  INITIAL_ABANDONED_CARTS,
  INITIAL_VISITOR_STATS,
  INITIAL_ACTIVITY_LOGS
} from './src/data/initialData.js';

dotenv.config();

export const app = express();
const PORT = 3000;

// Initialize in-memory database fallback
let products = [...INITIAL_PRODUCTS];
let orders = [...INITIAL_ORDERS];
let customers = [...INITIAL_CUSTOMERS];
let coupons: any[] = []; // Starts empty by default as requested. Coupons only active when admin adds them.
let abandonedCarts = [...INITIAL_ABANDONED_CARTS];
let visitorStats = { ...INITIAL_VISITOR_STATS };
let activityLogs = [...INITIAL_ACTIVITY_LOGS];
let siteSettings = {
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

// Initialize Gemini Client
let ai: GoogleGenAI | null = null;
try {
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
} catch (err) {
  console.error("Failed to initialize Gemini AI client:", err);
}

// Body parsing middlewares (generous limit so base64 image uploads fit)
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Log middleware helper
function addLog(action: string, userRole: string, details: string, ip: string = '127.0.0.1') {
  const newLog = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    ip,
    timestamp: new Date().toISOString(),
    action,
    userRole,
    details
  };
  activityLogs.unshift(newLog);
  if (activityLogs.length > 100) activityLogs.pop();
}

// ================= READ CACHE =================
// The DB round trip can be slow on poor network paths, so hot read endpoints are served
// from memory and refreshed at most once per TTL. Every write busts the relevant key,
// so admins/customers still see their own changes immediately.
const readCache: Record<string, { data: any; ts: number }> = {};
const CACHE_TTL_MS = 60_000;
const getCache = (key: string) => {
  const hit = readCache[key];
  return hit && Date.now() - hit.ts < CACHE_TTL_MS ? hit.data : null;
};
const setCache = (key: string, data: any) => { readCache[key] = { data, ts: Date.now() }; };
const bustCache = (...keys: string[]) => { for (const k of keys) delete readCache[k]; };

// ================= AUTH (JWT) =================
// Sessions are stateless, signed JWTs. The client can never grant itself access by
// editing localStorage — every protected route re-verifies the token's HMAC signature.
const JWT_SECRET = process.env.JWT_SECRET || 'INSECURE_DEV_SECRET_set_JWT_SECRET_in_env';
const JWT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const ADMIN_PASSWORDS = (process.env.ADMIN_PASSWORD ? [process.env.ADMIN_PASSWORD] : ['admin', 'admin123']);

if (!process.env.JWT_SECRET) {
  console.warn('[Auth] WARNING: JWT_SECRET is not set — using an insecure development secret. Set JWT_SECRET in your .env for production.');
}

function signToken(payload: Record<string, any>): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const body = { ...payload, iat: now, exp: now + JWT_TTL_SECONDS };
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(body)).toString('base64url');
  const data = `${h}.${p}`;
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): any | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const data = `${parts[0]}.${parts[1]}`;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(data).digest('base64url');
  const a = Buffer.from(parts[2]);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const body = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    if (body.exp && Math.floor(Date.now() / 1000) > body.exp) return null;
    return body;
  } catch {
    return null;
  }
}

function getAuthUser(req: any): any | null {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  return token ? verifyToken(token) : null;
}

function requireAdmin(req: any, res: any, next: any) {
  const u = getAuthUser(req);
  if (!u || u.role !== 'admin') return res.status(403).json({ error: 'Admin authorization required.' });
  req.authUser = u;
  next();
}

function requireAuth(req: any, res: any, next: any) {
  const u = getAuthUser(req);
  if (!u) return res.status(401).json({ error: 'Authentication required.' });
  req.authUser = u;
  next();
}

// Never leak the password field to any client.
function sanitizeCustomer(c: any) {
  if (!c) return c;
  const { password, ...safe } = c;
  return safe;
}

// Customer email + password login -> JWT
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });
  const cleanEmail = String(email).trim().toLowerCase();

  // Admin credentials (checked server-side)
  if ((cleanEmail === 'admin' || cleanEmail === 'admin@benchmark-t.com') && ADMIN_PASSWORDS.includes(password)) {
    addLog('Admin Login', 'Admin', 'Admin authenticated via login.');
    return res.json({ token: signToken({ sub: 'admin', role: 'admin' }), role: 'admin' });
  }

  if (isDbConnected) {
    try {
      const result = await query('SELECT * FROM customers WHERE LOWER(email) = LOWER($1)', [cleanEmail]);
      if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid email or password.' });
      const row = result.rows[0];
      if (row.is_guest) return res.status(401).json({ error: 'No account yet for this email — please sign up.' });
      if (String(row.password) !== String(password)) return res.status(401).json({ error: 'Invalid email or password.' });
      await query('UPDATE customers SET last_login = NOW() WHERE id = $1', [row.id]);
      return res.json({ token: signToken({ sub: row.id, role: 'customer', email: row.email }), role: 'customer', user: mapCustomerRow(row) });
    } catch (err: any) {
      console.error('Login error:', err);
      return res.status(500).json({ error: 'Login failed.' });
    }
  }

  const cust: any = customers.find(c => c.email.toLowerCase() === cleanEmail);
  if (!cust || cust.is_guest || String(cust.password) !== String(password)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  return res.json({ token: signToken({ sub: cust.id, role: 'customer', email: cust.email }), role: 'customer', user: sanitizeCustomer(cust) });
});

// Admin passcode login -> admin JWT
app.post('/api/auth/admin', (req, res) => {
  const { password } = req.body || {};
  if (!ADMIN_PASSWORDS.includes(password)) return res.status(401).json({ error: 'Invalid security credentials.' });
  addLog('Admin Login', 'Admin', 'Admin authenticated via console gate.');
  return res.json({ token: signToken({ sub: 'admin', role: 'admin' }), role: 'admin' });
});

// Resolve the current session from the token (source of truth for the client's role/identity).
app.get('/api/auth/me', async (req, res) => {
  const u = getAuthUser(req);
  if (!u) return res.status(401).json({ error: 'Not authenticated.' });
  if (u.role === 'admin') return res.json({ role: 'admin', user: { id: 'admin', name: 'Administrator' } });
  if (isDbConnected) {
    try {
      const r = await query('SELECT * FROM customers WHERE id = $1', [u.sub]);
      if (r.rows.length === 0) return res.status(404).json({ error: 'Account not found.' });
      return res.json({ role: 'customer', user: mapCustomerRow(r.rows[0]) });
    } catch {
      return res.status(500).json({ error: 'Failed to load profile.' });
    }
  }
  const cust = customers.find(c => c.id === u.sub);
  if (!cust) return res.status(404).json({ error: 'Account not found.' });
  return res.json({ role: 'customer', user: sanitizeCustomer(cust) });
});

// List available images under /public/images (admin, for the slider/layout picker).
app.get('/api/images', requireAdmin, (req, res) => {
  try {
    const root = path.join(process.cwd(), 'public', 'images');
    const walk = (dir: string, base: string): string[] => {
      let out: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          out = out.concat(walk(path.join(dir, entry.name), `${base}${entry.name}/`));
        } else if (/\.(png|jpe?g|webp|gif|avif)$/i.test(entry.name)) {
          out.push(`/images/${base}${entry.name}`);
        }
      }
      return out;
    };
    return res.json(walk(root, ''));
  } catch (err) {
    return res.json([]);
  }
});

// Upload an image (admin). Accepts a base64 data URL and writes it to /public/images/uploads.
app.post('/api/upload', requireAdmin, (req, res) => {
  try {
    const { filename, dataUrl } = req.body || {};
    if (!dataUrl || typeof dataUrl !== 'string') {
      return res.status(400).json({ error: 'Missing image data.' });
    }
    const match = dataUrl.match(/^data:image\/([a-z0-9.+-]+);base64,(.+)$/i);
    if (!match) {
      return res.status(400).json({ error: 'Only image files are allowed.' });
    }
    const sub = match[1].toLowerCase();
    const ext = sub === 'jpeg' ? 'jpg' : sub === 'svg+xml' ? 'svg' : (sub.replace(/[^a-z0-9]/g, '') || 'png');
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 12 * 1024 * 1024) {
      return res.status(413).json({ error: 'Image is too large (max 12MB).' });
    }
    const base = String(filename || 'upload')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-z0-9_-]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'upload';
    const safeName = `${base}-${Date.now()}.${ext}`;
    const dir = path.join(process.cwd(), 'public', 'images', 'uploads');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, safeName), buffer);
    const url = `/images/uploads/${safeName}`;
    addLog('Image Upload', 'Admin', `Uploaded image ${url}`);
    return res.json({ url });
  } catch (err: any) {
    console.error('Image upload failed:', err);
    return res.status(500).json({ error: 'Upload failed.' });
  }
});

// Converts base64 data-URLs in a product image list into real files under
// /public/images/uploads, so the database only ever stores lightweight URLs.
// Unconvertible entries are dropped rather than persisted as multi-MB blobs.
function persistDataUrlImages(images: any[]): string[] {
  return images
    .map((img: any) => {
      if (typeof img !== 'string') return '';
      if (!img.startsWith('data:')) return img;
      // Accept ANY image/* subtype — dropping an unknown type loses the admin's image.
      const m = img.match(/^data:image\/([a-z0-9.+-]+);base64,(.+)$/i);
      if (!m) return '';
      try {
        const sub = m[1].toLowerCase();
        const ext = sub === 'jpeg' ? 'jpg' : sub === 'svg+xml' ? 'svg' : (sub.replace(/[^a-z0-9]/g, '') || 'png');
        const dir = path.join(process.cwd(), 'public', 'images', 'uploads');
        fs.mkdirSync(dir, { recursive: true });
        const name = `product-${Date.now()}-${Math.floor(Math.random() * 10000)}.${ext}`;
        fs.writeFileSync(path.join(dir, name), Buffer.from(m[2], 'base64'));
        addLog('Image Materialized', 'System', `Converted pasted base64 product image to /images/uploads/${name}`);
        return `/images/uploads/${name}`;
      } catch {
        return '';
      }
    })
    .filter(Boolean);
}

// ---- Database engine management (admin) ----
app.get('/api/admin/database', requireAdmin, (req, res) => {
  res.json(getEngineInfo());
});

app.post('/api/admin/database', requireAdmin, async (req, res) => {
  const { engine, migrate } = req.body || {};
  if (engine !== 'turso' && engine !== 'postgres') {
    return res.status(400).json({ error: 'engine must be "turso" or "postgres".' });
  }
  try {
    // Optionally copy all data from the OTHER engine into the selected one before switching.
    let migration: Record<string, number> | null = null;
    if (migrate) {
      const source = engine === 'turso' ? 'postgres' : 'turso';
      migration = await migrateData(source as any, engine);
    }
    await setEngine(engine);
    bustCache('products', 'orders', 'coupons', 'settings', 'customers');
    addLog('Database Switch', 'Admin', `Active database engine set to ${engine}${migrate ? ' (data copied from ' + (engine === 'turso' ? 'postgres' : 'turso') + ')' : ''}.`);
    res.json({ ...getEngineInfo(), migration });
  } catch (err: any) {
    console.error('Database switch failed:', err);
    res.status(500).json({ error: err.message || 'Database switch failed.' });
  }
});

// ================= API ROUTES =================

// Products Endpoints
app.get('/api/products', async (req, res) => {
  if (isDbConnected) {
    const cached = getCache('products');
    if (cached) return res.json(cached);
    try {
      const result = await query('SELECT * FROM products ORDER BY id DESC');
      const dbProducts = result.rows.map(row => ({
        id: row.id,
        name: row.name,
        brand: row.brand,
        category: row.category,
        description: row.description,
        price: row.price,
        oldPrice: row.old_price,
        rating: row.rating,
        reviewsCount: row.reviews_count,
        stock: row.stock,
        images: row.images,
        specifications: row.specifications,
        deliveryEstimate: row.delivery_estimate,
        sku: row.sku,
        weight: row.weight,
        warranty: row.warranty,
        barcode: row.barcode,
        isFeatured: row.is_featured,
        isBackInStock: row.is_back_in_stock,
        isDiscounted: row.is_discounted
      }));
      setCache('products', dbProducts);
      return res.json(dbProducts);
    } catch (err: any) {
      console.error('Database query failed for products:', err);
    }
  }
  res.json(products);
});

app.post('/api/products', requireAdmin, async (req, res) => {
  bustCache('products');
  const imagesArray = persistDataUrlImages(Array.isArray(req.body.images)
    ? req.body.images
    : [req.body.images || 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400']);
  
  const newProduct = {
    ...req.body,
    id: req.body.id || `prod-${Date.now()}`,
    rating: parseFloat(req.body.rating) || 5.0,
    reviewsCount: parseInt(req.body.reviewsCount) || 0,
    price: parseFloat(req.body.price) || 0,
    oldPrice: req.body.oldPrice ? parseFloat(req.body.oldPrice) : undefined,
    stock: parseInt(req.body.stock) || 0,
    images: imagesArray,
    specifications: req.body.specifications || {},
    deliveryEstimate: req.body.deliveryEstimate || '2-3 Days',
    sku: req.body.sku || `SKU-${Date.now()}`,
    weight: req.body.weight || '0.5 kg',
    warranty: req.body.warranty || '2 Years Warranty',
    barcode: req.body.barcode || `${Math.floor(1000000000000 + Math.random() * 9000000000000)}`
  };

  if (isDbConnected) {
    try {
      await query(`
        INSERT INTO products (
          id, name, brand, category, description, price, old_price, rating, reviews_count, stock, 
          images, specifications, delivery_estimate, sku, weight, warranty, barcode, 
          is_featured, is_back_in_stock, is_discounted
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      `, [
        newProduct.id, newProduct.name, newProduct.brand, newProduct.category, newProduct.description,
        newProduct.price, newProduct.oldPrice || null, newProduct.rating, newProduct.reviewsCount, newProduct.stock,
        newProduct.images, JSON.stringify(newProduct.specifications), newProduct.deliveryEstimate, newProduct.sku,
        newProduct.weight, newProduct.warranty, newProduct.barcode, newProduct.isFeatured || false,
        newProduct.isBackInStock || false, newProduct.isDiscounted || false
      ]);
    } catch (err: any) {
      console.error('Database INSERT failed for product:', err);
      return res.status(500).json({ error: 'Database insert failed', details: err.message });
    }
  } else {
    products.unshift(newProduct);
  }

  addLog('Product Created', 'Admin', `Created product: ${newProduct.name} (${newProduct.sku})`);
  res.status(201).json(newProduct);
});

app.put('/api/products/:id', requireAdmin, async (req, res) => {
  bustCache('products');
  const { id } = req.params;

  if (isDbConnected) {
    try {
      const check = await query('SELECT * FROM products WHERE id = $1', [id]);
      if (check.rows.length === 0) return res.status(404).json({ error: 'Product not found' });
      const existing = check.rows[0];
      const imagesArray = persistDataUrlImages(Array.isArray(req.body.images) ? req.body.images : (req.body.images ? [req.body.images] : existing.images));
      
      const updated = {
        name: req.body.name || existing.name,
        brand: req.body.brand || existing.brand,
        category: req.body.category || existing.category,
        description: req.body.description || existing.description,
        price: parseFloat(req.body.price) || existing.price,
        old_price: req.body.oldPrice !== undefined ? (req.body.oldPrice ? parseFloat(req.body.oldPrice) : null) : existing.old_price,
        rating: parseFloat(req.body.rating) || existing.rating,
        reviews_count: parseInt(req.body.reviewsCount) !== undefined ? parseInt(req.body.reviewsCount) : existing.reviews_count,
        stock: parseInt(req.body.stock) !== undefined ? parseInt(req.body.stock) : existing.stock,
        images: imagesArray,
        specifications: req.body.specifications || existing.specifications,
        delivery_estimate: req.body.deliveryEstimate || existing.delivery_estimate,
        sku: req.body.sku || existing.sku,
        weight: req.body.weight || existing.weight,
        warranty: req.body.warranty || existing.warranty,
        barcode: req.body.barcode || existing.barcode,
        is_featured: req.body.isFeatured !== undefined ? req.body.isFeatured : existing.is_featured,
        is_back_in_stock: req.body.isBackInStock !== undefined ? req.body.isBackInStock : existing.is_back_in_stock,
        is_discounted: req.body.isDiscounted !== undefined ? req.body.isDiscounted : existing.is_discounted
      };

      await query(`
        UPDATE products SET 
          name=$1, brand=$2, category=$3, description=$4, price=$5, old_price=$6, rating=$7, reviews_count=$8, 
          stock=$9, images=$10, specifications=$11, delivery_estimate=$12, sku=$13, weight=$14, warranty=$15, 
          barcode=$16, is_featured=$17, is_back_in_stock=$18, is_discounted=$19
        WHERE id=$20
      `, [
        updated.name, updated.brand, updated.category, updated.description, updated.price, updated.old_price,
        updated.rating, updated.reviews_count, updated.stock, updated.images, JSON.stringify(updated.specifications),
        updated.delivery_estimate, updated.sku, updated.weight, updated.warranty, updated.barcode,
        updated.is_featured, updated.is_back_in_stock, updated.is_discounted, id
      ]);

      addLog('Product Updated', 'Admin', `Updated product: ${updated.name}`);
      return res.json({ id, ...req.body });
    } catch (err: any) {
      console.error('Database UPDATE failed for product:', err);
      return res.status(500).json({ error: 'Database update failed', details: err.message });
    }
  }

  // Fallback
  const idx = products.findIndex(p => p.id === id);
  if (idx !== -1) {
    products[idx] = {
      ...products[idx],
      ...req.body,
      price: parseFloat(req.body.price) || products[idx].price,
      oldPrice: req.body.oldPrice ? parseFloat(req.body.oldPrice) : undefined,
      stock: parseInt(req.body.stock) !== undefined ? parseInt(req.body.stock) : products[idx].stock,
    };
    addLog('Product Updated', 'Admin', `Updated product: ${products[idx].name}`);
    res.json(products[idx]);
  } else {
    res.status(404).json({ error: 'Product not found' });
  }
});

app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  bustCache('products');
  const { id } = req.params;

  if (isDbConnected) {
    try {
      await query('DELETE FROM products WHERE id = $1', [id]);
      addLog('Product Deleted', 'Admin', `Deleted product ID: ${id}`);
      return res.json({ success: true, deletedId: id });
    } catch (err: any) {
      console.error('Database DELETE failed for product:', err);
      return res.status(500).json({ error: 'Database delete failed', details: err.message });
    }
  }

  const idx = products.findIndex(p => p.id === id);
  if (idx !== -1) {
    const deleted = products[idx];
    products.splice(idx, 1);
    addLog('Product Deleted', 'Admin', `Deleted product: ${deleted.name}`);
    res.json({ success: true, deletedId: id });
  } else {
    res.status(404).json({ error: 'Product not found' });
  }
});

// Orders Endpoints — auth required; admins see all, customers see only their own.
app.get('/api/orders', requireAuth, async (req: any, res) => {
  const authUser = req.authUser;
  const isAdminUser = authUser.role === 'admin';
  if (isDbConnected) {
    // Cache the admin's full list only (customer lists are per-user).
    if (isAdminUser) {
      const cached = getCache('orders');
      if (cached) return res.json(cached);
    }
    try {
      const result = isAdminUser
        ? await query('SELECT * FROM orders ORDER BY date DESC, time DESC')
        : await query('SELECT * FROM orders WHERE customer_id = $1 ORDER BY date DESC, time DESC', [authUser.sub]);
      const dbOrders = result.rows.map(row => ({
        id: row.id,
        customerId: row.customer_id,
        customerName: row.customer_name,
        customerEmail: row.customer_email,
        customerPhone: row.customer_phone,
        address: row.address,
        gps: row.gps,
        items: row.items,
        subtotal: row.subtotal,
        shippingFee: row.shipping_fee,
        discount: row.discount,
        tax: row.tax,
        total: row.total,
        couponCode: row.coupon_code,
        status: row.status,
        trackingTimeline: row.tracking_timeline,
        date: row.date,
        time: row.time,
        notes: row.notes,
        paymentMethod: row.payment_method
      }));
      if (isAdminUser) setCache('orders', dbOrders);
      return res.json(dbOrders);
    } catch (err: any) {
      console.error('Database query failed for orders:', err);
    }
  }
  res.json(isAdminUser ? orders : orders.filter(o => o.customerId === authUser.sub));
});

app.post('/api/orders', async (req, res) => {
  bustCache('orders');
  // Never persist heavy base64 blobs inside order items — a few of those blow past
  // serverless response limits (6MB) and make every order fetch enormous.
  if (Array.isArray(req.body.items)) {
    req.body.items = req.body.items.map((it: any) => ({
      ...it,
      image: typeof it.image === 'string' && it.image.startsWith('data:') ? '' : it.image
    }));
  }
  const newOrder = {
    ...req.body,
    id: req.body.id || `ord-${1000 + orders.length + 1}`,
    date: req.body.date || new Date().toISOString().split('T')[0],
    time: req.body.time || new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
    status: req.body.status || 'received',
    trackingTimeline: req.body.trackingTimeline || [
      {
        status: 'received',
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
        note: 'Order submitted successfully via checkout.'
      }
    ]
  };

  if (isDbConnected) {
    try {
      // 1. Resolve or create customer account by email
      let customerId = newOrder.customerId;
      const emailCheck = await query('SELECT id, is_guest FROM customers WHERE LOWER(email) = LOWER($1)', [newOrder.customerEmail]);

      if (emailCheck.rows.length > 0) {
        // Customer already exists, attach the order and credit stats/points to them.
        customerId = emailCheck.rows[0].id;
        newOrder.customerId = customerId;
        // Real (non-guest) account -> the shopper can Sign In to see this order.
        newOrder.customerExisted = !emailCheck.rows[0].is_guest;

        await query(`
          UPDATE customers
          SET total_spent = total_spent + $1,
              order_count = order_count + 1,
              reward_points = reward_points + $2,
              last_login = NOW()
          WHERE id = $3
        `, [newOrder.total, Math.floor(newOrder.total * 0.05), customerId]);
      } else {
        // No account yet: create a GUEST record (claimable later via sign-up) and credit points.
        customerId = `cust-${Math.floor(Math.random() * 9000 + 1001)}`;
        newOrder.customerId = customerId;
        newOrder.customerExisted = false;

        await query(`
          INSERT INTO customers (id, name, email, phone, last_login, order_count, total_spent, reward_points, address, favorite_products, status, password, is_guest)
          VALUES ($1, $2, $3, $4, NOW(), 1, $5, $6, $7, '{}', 'active', $8, TRUE)
        `, [
          customerId,
          newOrder.customerName,
          newOrder.customerEmail,
          newOrder.customerPhone || '',
          newOrder.total,
          Math.floor(newOrder.total * 0.05),
          JSON.stringify(newOrder.address),
          `guest-${Math.random().toString(36).slice(2)}`
        ]);
        addLog('Guest Order', 'System', `Guest checkout by ${newOrder.customerName} (${newOrder.customerEmail}) - account pending claim.`);
      }

      await query(`
        INSERT INTO orders (
          id, customer_id, customer_name, customer_email, customer_phone, address, gps, items, 
          subtotal, shipping_fee, discount, tax, total, coupon_code, status, tracking_timeline, date, time, notes, payment_method
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      `, [
        newOrder.id, newOrder.customerId, newOrder.customerName, newOrder.customerEmail, newOrder.customerPhone,
        JSON.stringify(newOrder.address), JSON.stringify(newOrder.gps || null), JSON.stringify(newOrder.items),
        newOrder.subtotal, newOrder.shippingFee, newOrder.discount, newOrder.tax, newOrder.total,
        newOrder.couponCode || null, newOrder.status, JSON.stringify(newOrder.trackingTimeline),
        newOrder.date, newOrder.time, newOrder.notes || null, newOrder.paymentMethod
      ]);
      // NOTE: stock is NOT deducted at checkout — it is deducted when the order is marked delivered.

    } catch (err: any) {
      console.error('Database INSERT failed for order:', err);
      return res.status(500).json({ error: 'Database insert failed', details: err.message });
    }
  } else {
    // Stock is deducted on delivery, not at checkout.
    orders.unshift(newOrder);

    // Update or create customer
    const emailLower = newOrder.customerEmail.toLowerCase();
    const custIdx = customers.findIndex(c => c.email.toLowerCase() === emailLower);
    if (custIdx !== -1) {
      // Existing
      customers[custIdx].totalSpent = parseFloat((customers[custIdx].totalSpent + newOrder.total).toFixed(2));
      customers[custIdx].orderCount += 1;
      customers[custIdx].rewardPoints += Math.floor(newOrder.total * 0.05);
      newOrder.customerId = customers[custIdx].id;
      newOrder.customerExisted = !(customers[custIdx] as any).is_guest;
    } else {
      // Create claimable GUEST record
      const newCustId = `cust-${Math.floor(Math.random() * 9000 + 1001)}`;
      newOrder.customerId = newCustId;
      newOrder.customerExisted = false;
      const newCustomer = {
        id: newCustId,
        name: newOrder.customerName,
        email: newOrder.customerEmail,
        phone: newOrder.customerPhone || '',
        lastLogin: new Date().toISOString(),
        orderCount: 1,
        totalSpent: newOrder.total,
        rewardPoints: Math.floor(newOrder.total * 0.05),
        address: newOrder.address,
        favoriteProducts: [],
        status: 'active' as const,
        password: `guest-${Math.random().toString(36).slice(2)}`,
        is_guest: true
      };
      customers.push(newCustomer as any);
      addLog('Guest Order', 'System', `Guest checkout by ${newOrder.customerName} (${newOrder.customerEmail}) - account pending claim.`);
    }
  }

  addLog('Order Placed', 'Customer', `Placed order ${newOrder.id} with total TND ${newOrder.total}`);
  res.status(201).json(newOrder);
});

app.put('/api/orders/:id', requireAdmin, async (req, res) => {
  // Status changes affect the orders list and (on deliver/cancel) product stock.
  bustCache('orders', 'products');
  const { id } = req.params;
  const newStatus = req.body.status;

  if (isDbConnected) {
    try {
      const existing = await query('SELECT items, stock_applied FROM orders WHERE id = $1', [id]);
      if (existing.rows.length === 0) return res.status(404).json({ error: 'Order not found' });
      const items = existing.rows[0].items || [];
      let stockApplied = existing.rows[0].stock_applied === true;

      // Deduct stock the first time an order is delivered; restore it if a delivered order is cancelled.
      if (newStatus === 'delivered' && !stockApplied) {
        for (const item of items) {
          await query('UPDATE products SET stock = GREATEST(0, stock - $1) WHERE id = $2', [item.quantity, item.productId]);
          const check = await query('SELECT name, stock FROM products WHERE id = $1', [item.productId]);
          if (check.rows.length > 0) {
            const p = check.rows[0];
            if (p.stock === 0) addLog('Inventory Alert', 'System', `${p.name} is now out of stock!`);
            else if (p.stock < 5) addLog('Inventory Warning', 'System', `${p.name} is running low (${p.stock} remaining).`);
          }
        }
        stockApplied = true;
        addLog('Inventory Deduction', 'System', `Order ${id} delivered — stock deducted.`);
      } else if (newStatus === 'cancelled' && stockApplied) {
        for (const item of items) {
          await query('UPDATE products SET stock = stock + $1 WHERE id = $2', [item.quantity, item.productId]);
        }
        stockApplied = false;
        addLog('Inventory Restock', 'System', `Order ${id} cancelled — stock restored.`);
      }

      await query('UPDATE orders SET status = $1, tracking_timeline = $2, stock_applied = $3 WHERE id = $4', [
        newStatus,
        JSON.stringify(req.body.trackingTimeline),
        stockApplied,
        id
      ]);
      addLog('Order Updated', 'Admin', `Updated Order ${id} status to ${newStatus}`);
      return res.json({ id, ...req.body });
    } catch (err: any) {
      console.error('Database UPDATE failed for order:', err);
      return res.status(500).json({ error: 'Database update failed', details: err.message });
    }
  }

  const idx = orders.findIndex(o => o.id === id);
  if (idx !== -1) {
    const order: any = orders[idx];
    let stockApplied = order.stock_applied === true;
    if (newStatus === 'delivered' && !stockApplied) {
      (order.items || []).forEach((item: any) => {
        const pIdx = products.findIndex(p => p.id === item.productId);
        if (pIdx !== -1) {
          products[pIdx].stock = Math.max(0, products[pIdx].stock - item.quantity);
          if (products[pIdx].stock === 0) addLog('Inventory Alert', 'System', `${products[pIdx].name} is now out of stock!`);
          else if (products[pIdx].stock < 5) addLog('Inventory Warning', 'System', `${products[pIdx].name} is running low (${products[pIdx].stock} remaining).`);
        }
      });
      stockApplied = true;
    } else if (newStatus === 'cancelled' && stockApplied) {
      (order.items || []).forEach((item: any) => {
        const pIdx = products.findIndex(p => p.id === item.productId);
        if (pIdx !== -1) products[pIdx].stock += item.quantity;
      });
      stockApplied = false;
    }
    orders[idx] = { ...order, ...req.body, stock_applied: stockApplied };
    addLog('Order Updated', 'Admin', `Updated Order ${id} status to ${newStatus}`);
    res.json(orders[idx]);
  } else {
    res.status(404).json({ error: 'Order not found' });
  }
});

// Maps a DB customer row (snake_case) to the API shape (camelCase)
function mapCustomerRow(row: any) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    totalSpent: row.total_spent,
    orderCount: row.order_count,
    lastLogin: row.last_login,
    favoriteProducts: row.favorite_products,
    rewardPoints: row.reward_points,
    status: row.status
    // NOTE: password is intentionally never returned to clients.
  };
}

// Customers Endpoints
app.get('/api/customers', requireAdmin, async (req, res) => {
  if (isDbConnected) {
    try {
      const result = await query('SELECT * FROM customers ORDER BY total_spent DESC');
      const dbCustomers = result.rows.map(mapCustomerRow);
      return res.json(dbCustomers);
    } catch (err: any) {
      console.error('Database query failed for customers:', err);
    }
  }
  res.json(customers.map(sanitizeCustomer));
});

app.post('/api/customers', async (req, res) => {
  const { name, email, password, phone } = req.body;
  const newCustId = `cust-${Math.floor(Math.random() * 9000 + 1001)}`;
  
  const newCustomer = {
    id: newCustId,
    name,
    email,
    phone: phone || '',
    address: undefined,
    totalSpent: 0.0,
    orderCount: 0,
    lastLogin: new Date().toISOString(),
    favoriteProducts: [],
    rewardPoints: 0,
    status: 'active' as const,
    password: password || '123456'
  };

  if (isDbConnected) {
    try {
      // Check if email already exists (and whether it's an unclaimed guest account).
      const emailCheck = await query('SELECT id, is_guest FROM customers WHERE LOWER(email) = LOWER($1)', [email]);
      if (emailCheck.rows.length > 0) {
        const existing = emailCheck.rows[0];
        if (!existing.is_guest) {
          return res.status(400).json({ error: 'Email already registered.' });
        }
        // CLAIM: a guest account (created during a prior guest checkout) becomes a real
        // account, keeping its order history and loyalty points.
        await query(`
          UPDATE customers SET name = $1, phone = $2, password = $3, is_guest = FALSE, last_login = NOW()
          WHERE id = $4
        `, [name, phone || '', password || '123456', existing.id]);
        addLog('Account Claimed', 'System', `Guest account claimed by ${name} (${email})`);
        const claimed = await query('SELECT * FROM customers WHERE id = $1', [existing.id]);
        const claimedUser = mapCustomerRow(claimed.rows[0]);
        return res.status(200).json({ token: signToken({ sub: claimedUser.id, role: 'customer', email: claimedUser.email }), user: claimedUser });
      }

      await query(`
        INSERT INTO customers (id, name, email, phone, last_login, order_count, total_spent, reward_points, address, favorite_products, status, password, is_guest)
        VALUES ($1, $2, $3, $4, NOW(), 0, 0.0, 0, null, '{}', 'active', $5, FALSE)
      `, [newCustId, name, email, phone || '', password || '123456']);

      addLog('Account Creation', 'System', `New account registered for ${name} (${email})`);
      return res.status(201).json({ token: signToken({ sub: newCustId, role: 'customer', email }), user: sanitizeCustomer(newCustomer) });
    } catch (err: any) {
      console.error('Database query failed for creating customer:', err);
      return res.status(500).json({ error: 'Database insert failed', details: err.message });
    }
  } else {
    const emailLower = email.toLowerCase();
    const existingIdx = customers.findIndex(c => c.email.toLowerCase() === emailLower);
    if (existingIdx !== -1) {
      const existing = customers[existingIdx] as any;
      if (!existing.is_guest) {
        return res.status(400).json({ error: 'Email already registered.' });
      }
      // Claim the in-memory guest account
      existing.name = name;
      existing.phone = phone || '';
      existing.password = password || '123456';
      existing.is_guest = false;
      addLog('Account Claimed', 'System', `Guest account claimed by ${name} (${email})`);
      return res.status(200).json({ token: signToken({ sub: existing.id, role: 'customer', email: existing.email }), user: sanitizeCustomer(existing) });
    }
    customers.push(newCustomer);
    addLog('Account Creation', 'System', `New account registered for ${name} (${email})`);
  }

  res.status(201).json({ token: signToken({ sub: newCustId, role: 'customer', email }), user: sanitizeCustomer(newCustomer) });
});

// Google Sign-In / Sign-Up: verify the ID token, then find-or-create the customer.
app.post('/api/auth/google', async (req, res) => {
  const { credential } = req.body || {};
  if (!credential) {
    return res.status(400).json({ error: 'Missing Google credential.' });
  }

  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) {
    return res.status(500).json({ error: 'Google Sign-In is not configured. Set VITE_GOOGLE_CLIENT_ID in the server .env file.' });
  }

  // Verify the JWT ID token with Google's tokeninfo endpoint (validates signature + expiry server-side).
  let payload: any;
  try {
    const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    if (!verifyRes.ok) throw new Error('token rejected');
    payload = await verifyRes.json();
  } catch {
    return res.status(401).json({ error: 'Could not verify Google token.' });
  }

  // Critical checks: audience must be OUR client id, issuer must be Google, email must be verified.
  const validIssuers = ['accounts.google.com', 'https://accounts.google.com'];
  if (payload.aud !== clientId || !validIssuers.includes(payload.iss)) {
    return res.status(401).json({ error: 'Google token failed validation.' });
  }
  if (!payload.email || payload.email_verified === 'false' || payload.email_verified === false) {
    return res.status(401).json({ error: 'Your Google email address is not verified.' });
  }

  const email = String(payload.email).toLowerCase();
  const name = payload.name || payload.given_name || email.split('@')[0];
  const randomPass = `google-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

  if (isDbConnected) {
    try {
      const found = await query('SELECT * FROM customers WHERE LOWER(email) = LOWER($1)', [email]);
      if (found.rows.length > 0) {
        const row = found.rows[0];
        // Signing in with a verified Google identity also claims a pending guest account.
        await query('UPDATE customers SET last_login = NOW(), is_guest = FALSE WHERE id = $1', [row.id]);
        addLog('Google Sign-In', 'System', `${name} (${email}) signed in with Google.`);
        const u = mapCustomerRow(row);
        return res.json({ token: signToken({ sub: u.id, role: 'customer', email: u.email }), user: u });
      }
      const newId = `cust-${Math.floor(Math.random() * 9000 + 1001)}`;
      await query(`
        INSERT INTO customers (id, name, email, phone, last_login, order_count, total_spent, reward_points, address, favorite_products, status, password, is_guest)
        VALUES ($1, $2, $3, '', NOW(), 0, 0.0, 0, null, '{}', 'active', $4, FALSE)
      `, [newId, name, email, randomPass]);
      addLog('Account Creation', 'System', `New Google account registered for ${name} (${email})`);
      const created = await query('SELECT * FROM customers WHERE id = $1', [newId]);
      const cu = mapCustomerRow(created.rows[0]);
      return res.json({ token: signToken({ sub: cu.id, role: 'customer', email: cu.email }), user: cu });
    } catch (err: any) {
      console.error('Database error during Google sign-in:', err);
      return res.status(500).json({ error: 'Database error during Google sign-in.' });
    }
  }

  // In-memory fallback (offline mode)
  let cust = customers.find(c => c.email.toLowerCase() === email);
  if (!cust) {
    cust = {
      id: `cust-${Math.floor(Math.random() * 9000 + 1001)}`,
      name,
      email,
      phone: '',
      address: undefined,
      totalSpent: 0.0,
      orderCount: 0,
      lastLogin: new Date().toISOString(),
      favoriteProducts: [],
      rewardPoints: 0,
      status: 'active' as const,
      password: randomPass
    };
    customers.push(cust);
    addLog('Account Creation', 'System', `New Google account registered for ${name} (${email})`);
  } else {
    (cust as any).is_guest = false;
    addLog('Google Sign-In', 'System', `${name} (${email}) signed in with Google.`);
  }
  return res.json({ token: signToken({ sub: cust.id, role: 'customer', email: cust.email }), user: sanitizeCustomer(cust) });
});

// Coupons Endpoints
app.get('/api/coupons', async (req, res) => {
  if (isDbConnected) {
    const cached = getCache('coupons');
    if (cached) return res.json(cached);
    try {
      const result = await query('SELECT * FROM coupons ORDER BY code ASC');
      const dbCoupons = result.rows.map(row => ({
        code: row.code,
        discountType: row.discount_type,
        discountValue: row.discount_value,
        minPurchase: row.min_purchase,
        isActive: row.is_active
      }));
      setCache('coupons', dbCoupons);
      return res.json(dbCoupons);
    } catch (err: any) {
      console.error('Database query failed for coupons:', err);
    }
  }
  res.json(coupons);
});

app.post('/api/coupons', requireAdmin, async (req, res) => {
  bustCache('coupons');
  const { code, discountType, discountValue, minPurchase, isActive } = req.body;
  const newCoupon = {
    code: (code || '').toUpperCase(),
    discountType: discountType || 'percent',
    discountValue: parseFloat(discountValue) || 0,
    minPurchase: parseFloat(minPurchase) || 0,
    isActive: isActive !== undefined ? isActive : true
  };

  if (isDbConnected) {
    try {
      await query(`
        INSERT INTO coupons (code, discount_type, discount_value, min_purchase, is_active)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (code) DO UPDATE SET
          discount_type = EXCLUDED.discount_type,
          discount_value = EXCLUDED.discount_value,
          min_purchase = EXCLUDED.min_purchase,
          is_active = EXCLUDED.is_active
      `, [newCoupon.code, newCoupon.discountType, newCoupon.discountValue, newCoupon.minPurchase, newCoupon.isActive]);
    } catch (err: any) {
      console.error('Database INSERT/UPSERT failed for coupon:', err);
      return res.status(500).json({ error: 'Failed to save coupon to DB', details: err.message });
    }
  } else {
    const idx = coupons.findIndex(c => c.code.toUpperCase() === newCoupon.code);
    if (idx !== -1) {
      coupons[idx] = newCoupon;
    } else {
      coupons.unshift(newCoupon);
    }
  }

  addLog('Coupon Created/Updated', 'Admin', `Admin created/updated promo coupon: ${newCoupon.code}`);
  res.status(201).json(newCoupon);
});

// Site Settings Endpoints
app.get('/api/settings', async (req, res) => {
  if (isDbConnected) {
    const cached = getCache('settings');
    if (cached) return res.json(cached);
    try {
      const result = await query('SELECT settings FROM site_settings WHERE id = 1');
      if (result.rows.length > 0) {
        setCache('settings', result.rows[0].settings);
        return res.json(result.rows[0].settings);
      }
    } catch (err: any) {
      console.error('Database query failed for settings:', err);
    }
  }
  res.json(siteSettings);
});

app.post('/api/settings', requireAdmin, async (req, res) => {
  bustCache('settings');
  const newSettings = req.body;
  if (isDbConnected) {
    try {
      await query('UPDATE site_settings SET settings = $1 WHERE id = 1', [JSON.stringify(newSettings)]);
    } catch (err: any) {
      console.error('Database UPDATE failed for settings:', err);
      return res.status(500).json({ error: 'Failed to update settings in DB', details: err.message });
    }
  } else {
    siteSettings = newSettings;
  }
  res.json({ success: true, settings: newSettings });
});

// Stats and Analytics Endpoint
app.get('/api/stats', requireAdmin, async (req, res) => {
  let todaysSales = 0;
  let todaysOrdersCount = 0;
  let totalRevenue = 0;
  let ordersCount = 0;
  let customersCount = 0;

  if (isDbConnected) {
    try {
      const today = new Date().toISOString().split('T')[0];
      const statsQuery = await query(`
        SELECT 
          COALESCE(SUM(CASE WHEN date = $1 THEN total ELSE 0 END), 0) as today_sales,
          COUNT(CASE WHEN date = $1 THEN 1 END) as today_orders,
          COALESCE(SUM(total), 0) as total_revenue,
          COUNT(*) as total_orders
        FROM orders
      `, [today]);

      const custCountQuery = await query('SELECT COUNT(*) FROM customers');

      todaysSales = parseFloat(statsQuery.rows[0].today_sales);
      todaysOrdersCount = parseInt(statsQuery.rows[0].today_orders);
      totalRevenue = parseFloat(statsQuery.rows[0].total_revenue);
      ordersCount = parseInt(statsQuery.rows[0].total_orders);
      customersCount = parseInt(custCountQuery.rows[0].count);
    } catch (err) {
      console.error('Failed to query DB stats:', err);
    }
  } else {
    const today = new Date().toISOString().split('T')[0];
    const todaysOrders = orders.filter(o => o.date === today);
    todaysSales = todaysOrders.reduce((sum, o) => sum + o.total, 0);
    todaysOrdersCount = todaysOrders.length;
    totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
    ordersCount = orders.length;
    customersCount = customers.length;
  }

  res.json({
    todaysSales: parseFloat(todaysSales.toFixed(2)),
    todaysOrdersCount,
    totalRevenue: parseFloat(totalRevenue.toFixed(2)),
    ordersCount,
    customersCount,
    abandonedCartsCount: abandonedCarts.length,
    visitorStats,
    activityLogs,
    abandonedCarts,
    dbStatusLog
  });
});

// Gemini Chatbot Endpoint
app.post('/api/chatbot', async (req, res) => {
  const { message, history, image } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  if (!ai) {
    // Graceful fallback if Gemini API Key is missing or client failed to initialize
    const simpleReplies = [
      "I am your Benchmark-ia tech assistant. Our top products are the G PRO X Superlight mouse and the ROG Strix RTX 4090!",
      "I can assist you with keyboard recommendations, networking gear, or tracking your order. What would you like to know?",
      "Need advice on building a gaming PC? ASUS RTX 4090 and Samsung 990 PRO M.2 SSD are highly recommended for ultimate speeds.",
      "Check out our coupons like TECH10 for 10% off your next technology upgrade!"
    ];
    const mockReply = simpleReplies[Math.floor(Math.random() * simpleReplies.length)];
    const attachedMsg = image ? " (I notice you imported/uploaded an image! To analyze it, please make sure to configure your GEMINI_API_KEY in the Secrets panel.)" : "";
    return res.json({ reply: `[Offline Mode] ${mockReply}${attachedMsg}` });
  }

  try {
    const formattedHistory = (history || []).map((h: any) => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.text }]
    }));

    // System instructions for the hardware and PC tech persona
    const systemInstruction = `
      You are Benchmark-ia, the friendly, expert AI Assistant for Benchmark-T.com ("Everything Your PC Needs.").
      You have deep technical knowledge about PC components, gaming gear, networking, and electronics.
      Your goals are to:
      1. Help customers find appropriate parts, check compatibility (e.g., matching the Samsung 990 PRO NVMe SSD with appropriate motherboards, or checking power supply recommendations like a 1000W PSU for the ROG Strix RTX 4090).
      2. Promote Benchmark-T store items.
      3. Offer friendly, professional, concise answers.
      4. If users upload or import an image, analyze it technically! It could be a hardware part, motherboard socket, PC setup, screenshot of a compatibility error, etc. Provide detailed insights about the image.
      5. If users ask about coupons, tell them about "TECH10" (10% off) or "BCH50" ($50 off over $300).
      Current available store products to recommend: ${JSON.stringify(products.map(p => ({ id: p.id, name: p.name, brand: p.brand, price: p.price, stock: p.stock })))}.
      Stay focused and helpful. Keep responses relatively short and well-formatted using markdown.
    `;

    // Query Gemini
    const contents: any[] = [...formattedHistory];

    // Current turn part structure
    const currentParts: any[] = [];
    if (image && image.data && image.mimeType) {
      currentParts.push({
        inlineData: {
          mimeType: image.mimeType,
          data: image.data // base64 string without data:image/... prefix
        }
      });
    }
    currentParts.push({ text: message });

    contents.push({ role: 'user', parts: currentParts });

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents,
      config: {
        systemInstruction,
        temperature: 0.7
      }
    });

    const replyText = response.text || "I am here to help you upgrade your setup. Let me know what you need!";
    res.json({ reply: replyText });
  } catch (error: any) {
    console.error("Gemini chatbot error:", error);
    res.status(500).json({ error: 'Chatbot failed to generate response', details: error.message });
  }
});

// ================= VITE OR STATIC SERVING =================

async function startServer() {
  // Initialize Database pools (full init: applies schema migrations on the long-lived server)
  await initializeDatabase(true);

  if (process.env.NODE_ENV !== "production") {
    // Dev Mode: Integrate Vite as middleware (dynamic import keeps vite out of production bundles)
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production Mode: Serve static build files
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Running on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'} mode)`);
  });
}

if (!process.env.NETLIFY && !process.env.LAMBDA_TASK_ROOT) {
  startServer();
}
