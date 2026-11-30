import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { db, initializeDatabase } from './src/server/db.ts';
import {
  createSession,
  deleteSession,
  hashPassword,
  requireAdmin,
  verifyPassword,
  type AuthenticatedRequest,
} from './src/server/auth.ts';
import { sendTelegramNotification } from './src/server/telegram.ts';

initializeDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Simple in-memory rate limiter for auth & public submissions
const rateStore = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const record = rateStore.get(key);
    if (!record || record.resetAt < now) {
      rateStore.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (record.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    record.count += 1;
    next();
  };
}

// Secure image upload setup
const uploadDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TO_EXT[file.mimetype] || '.jpg';
    const randomName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
    cb(null, randomName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TO_EXT[file.mimetype]) {
      cb(new Error('Only JPG, PNG, and WebP images are permitted.'));
      return;
    }
    cb(null, true);
  },
});

app.use('/uploads', express.static(uploadDir));

// Helpers
function cleanString(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidHttpUrl(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return url.startsWith('/uploads/') || url.startsWith('/src/assets/');
  }
}

function generateCode(prefix: string): string {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${rand}`;
}

function getPublicSettings(): Record<string, string> {
  const rows = db
    .prepare(`SELECT setting_key, setting_value FROM site_settings WHERE setting_key != 'telegram_chat_id'`)
    .all() as Array<{ setting_key: string; setting_value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[r.setting_key] = r.setting_value;
  }
  return map;
}

// ==========================================
// PUBLIC API ROUTES
// ==========================================

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/public/bootstrap', (_req, res) => {
  const settings = getPublicSettings();
  const categories = db.prepare(`SELECT * FROM categories ORDER BY sort_order ASC`).all();
  const services = db
    .prepare(`SELECT * FROM services WHERE is_active = 1 ORDER BY service_type ASC, sort_order ASC`)
    .all();
  const featuredProducts = db
    .prepare(
      `SELECT p.*, c.slug AS category_slug, c.name_uz AS category_uz, c.name_ru AS category_ru, c.name_en AS category_en
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = 1 AND p.is_featured = 1
       ORDER BY p.id DESC LIMIT 6`
    )
    .all();
  const featuredProjects = db
    .prepare(
      `SELECT * FROM portfolio_projects WHERE is_featured = 1 ORDER BY id DESC LIMIT 6`
    )
    .all();
  const reviews = db
    .prepare(
      `SELECT id, author_name, service_area, comment, created_at
       FROM customer_reviews WHERE is_approved = 1 ORDER BY id DESC LIMIT 6`
    )
    .all();

  const stats = {
    activeServices: (
      db.prepare(`SELECT COUNT(*) AS cnt FROM services WHERE is_active = 1`).get() as { cnt: number }
    ).cnt,
    catalogProducts: (
      db.prepare(`SELECT COUNT(*) AS cnt FROM products WHERE is_active = 1`).get() as { cnt: number }
    ).cnt,
    portfolioProjects: (
      db.prepare(`SELECT COUNT(*) AS cnt FROM portfolio_projects`).get() as { cnt: number }
    ).cnt,
    completedOrders: (
      db.prepare(`SELECT COUNT(*) AS cnt FROM orders WHERE status = 'completed'`).get() as { cnt: number }
    ).cnt,
  };

  res.json({
    settings,
    categories,
    services,
    featuredProducts,
    featuredProjects,
    reviews,
    stats,
  });
});

app.get('/api/settings', (_req, res) => {
  res.json(getPublicSettings());
});

app.get('/api/services', (req, res) => {
  const type = cleanString(req.query.type, 40);
  if (type === 'phone_service' || type === 'web_studio') {
    const rows = db
      .prepare(
        `SELECT * FROM services WHERE is_active = 1 AND service_type = ? ORDER BY sort_order ASC`
      )
      .all(type);
    res.json(rows);
    return;
  }
  const rows = db
    .prepare(`SELECT * FROM services WHERE is_active = 1 ORDER BY service_type ASC, sort_order ASC`)
    .all();
  res.json(rows);
});

app.get('/api/products', (req, res) => {
  const category = cleanString(req.query.category, 60);
  const search = cleanString(req.query.search, 120);
  const minPrice = Number(req.query.minPrice);
  const maxPrice = Number(req.query.maxPrice);
  const sort = cleanString(req.query.sort, 30);

  const conditions: string[] = ['p.is_active = 1'];
  const params: unknown[] = [];

  if (category && category !== 'all') {
    conditions.push('c.slug = ?');
    params.push(category);
  }

  if (search) {
    conditions.push(
      `(p.name_uz LIKE ? OR p.name_ru LIKE ? OR p.name_en LIKE ? OR p.description_uz LIKE ? OR p.description_ru LIKE ? OR p.description_en LIKE ?)`
    );
    const like = `%${search}%`;
    params.push(like, like, like, like, like, like);
  }

  if (!Number.isNaN(minPrice) && minPrice > 0) {
    conditions.push('p.price >= ?');
    params.push(minPrice);
  }

  if (!Number.isNaN(maxPrice) && maxPrice > 0) {
    conditions.push('p.price <= ?');
    params.push(maxPrice);
  }

  let orderBy = 'p.is_featured DESC, p.id DESC';
  if (sort === 'price_asc') orderBy = 'p.price ASC, p.id DESC';
  else if (sort === 'price_desc') orderBy = 'p.price DESC, p.id DESC';
  else if (sort === 'newest') orderBy = 'p.id DESC';

  const sql = `
    SELECT p.*, c.slug AS category_slug, c.name_uz AS category_uz, c.name_ru AS category_ru, c.name_en AS category_en
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY ${orderBy}
  `;

  const products = db.prepare(sql).all(...params);
  const categories = db.prepare(`SELECT * FROM categories ORDER BY sort_order ASC`).all();
  res.json({ products, categories });
});

app.get('/api/portfolio', (req, res) => {
  const category = cleanString(req.query.category, 60);
  if (category && category !== 'all') {
    const rows = db
      .prepare(`SELECT * FROM portfolio_projects WHERE category = ? ORDER BY id DESC`)
      .all(category);
    res.json(rows);
    return;
  }
  const rows = db.prepare(`SELECT * FROM portfolio_projects ORDER BY is_featured DESC, id DESC`).all();
  res.json(rows);
});

// Create Order (Phone Service, Web Studio Quote, or Phone Market Cart)
app.post('/api/orders', rateLimit(20, 60_000), async (req, res) => {
  try {
    const customerName = cleanString(req.body.customerName, 120);
    const phone = cleanString(req.body.phone, 40);
    const orderCategory = cleanString(req.body.orderCategory, 30);
    const serviceId = req.body.serviceId ? Number(req.body.serviceId) : null;
    const deviceBrand = cleanString(req.body.deviceBrand, 80);
    const deviceModel = cleanString(req.body.deviceModel, 100);
    const problemDescription = cleanString(req.body.problemDescription, 2000);
    const preferredContact = cleanString(req.body.preferredContact, 30) || 'telegram';
    const itemsInput = Array.isArray(req.body.items) ? req.body.items : [];

    if (!customerName || customerName.length < 2) {
      res.status(400).json({ error: 'Customer name is required (at least 2 characters).' });
      return;
    }
    if (!phone || phone.replace(/\D/g, '').length < 7) {
      res.status(400).json({ error: 'A valid phone number is required.' });
      return;
    }
    if (!['phone_service', 'web_studio', 'phone_market'].includes(orderCategory)) {
      res.status(400).json({ error: 'Invalid order category.' });
      return;
    }
    if (!['telegram', 'phone', 'whatsapp'].includes(preferredContact)) {
      res.status(400).json({ error: 'Invalid preferred contact method.' });
      return;
    }

    let requestedItemLabel = '';
    let computedTotal = 0;

    const createOrderTx = db.transaction(() => {
      // Upsert customer
      const existingCustomer = db
        .prepare(`SELECT id FROM customers WHERE phone = ?`)
        .get(phone) as { id: number } | undefined;

      let customerId: number;
      if (existingCustomer) {
        customerId = existingCustomer.id;
        db.prepare(`UPDATE customers SET full_name = ?, preferred_contact = ? WHERE id = ?`).run(
          customerName,
          preferredContact,
          customerId
        );
      } else {
        const resCust = db
          .prepare(`INSERT INTO customers (full_name, phone, preferred_contact) VALUES (?, ?, ?)`)
          .run(customerName, phone, preferredContact);
        customerId = Number(resCust.lastInsertRowid);
      }

      if (orderCategory === 'phone_market') {
        if (itemsInput.length === 0) {
          throw new Error('EMPTY_CART');
        }
        const validatedItems: Array<{
          productId: number;
          name: string;
          quantity: number;
          unitPrice: number;
          lineTotal: number;
        }> = [];

        for (const rawItem of itemsInput) {
          const productId = Number(rawItem.productId);
          const qty = Math.floor(Number(rawItem.quantity));
          if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(qty) || qty <= 0) {
            throw new Error('INVALID_CART_ITEM');
          }
          const product = db
            .prepare(`SELECT id, name_en, price, stock_quantity, is_active FROM products WHERE id = ?`)
            .get(productId) as
            | { id: number; name_en: string; price: number; stock_quantity: number; is_active: number }
            | undefined;

          if (!product || product.is_active !== 1) {
            throw new Error('PRODUCT_NOT_FOUND');
          }
          if (product.stock_quantity < qty) {
            throw new Error(`INSUFFICIENT_STOCK:${product.name_en}`);
          }

          const lineTotal = Number((product.price * qty).toFixed(2));
          computedTotal += lineTotal;
          validatedItems.push({
            productId: product.id,
            name: product.name_en,
            quantity: qty,
            unitPrice: product.price,
            lineTotal,
          });
        }

        const orderCode = generateCode('ORD');
        const orderRes = db
          .prepare(
            `INSERT INTO orders (
              order_code, customer_id, order_category, service_id, status,
              device_brand, device_model, problem_description, preferred_contact, total_amount
            ) VALUES (?, ?, 'phone_market', NULL, 'new', '', '', ?, ?, ?)`
          )
          .run(orderCode, customerId, problemDescription, preferredContact, computedTotal);

        const orderId = Number(orderRes.lastInsertRowid);
        const insertItem = db.prepare(
          `INSERT INTO order_items (order_id, product_id, item_name, quantity, unit_price, line_total)
           VALUES (?, ?, ?, ?, ?, ?)`
        );
        const decStock = db.prepare(
          `UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = datetime('now') WHERE id = ?`
        );

        for (const item of validatedItems) {
          insertItem.run(orderId, item.productId, item.name, item.quantity, item.unitPrice, item.lineTotal);
          decStock.run(item.quantity, item.productId);
        }

        db.prepare(
          `INSERT INTO transactions (order_id, amount, currency, payment_method, status) VALUES (?, ?, 'USD', 'pending', 'pending')`
        ).run(orderId, computedTotal);

        requestedItemLabel = validatedItems.map((i) => `${i.name} x${i.quantity}`).join(', ');
        return { orderId, orderCode, requestedItemLabel };
      } else {
        // phone_service or web_studio
        let serviceTitle = cleanString(req.body.serviceName, 140) || orderCategory;
        let startingPrice = 0;
        let resolvedServiceId: number | null = null;

        if (serviceId && Number.isInteger(serviceId)) {
          const svc = db
            .prepare(`SELECT id, title_en, starting_price, service_type FROM services WHERE id = ? AND is_active = 1`)
            .get(serviceId) as
            | { id: number; title_en: string; starting_price: number; service_type: string }
            | undefined;
          if (svc) {
            resolvedServiceId = svc.id;
            serviceTitle = svc.title_en;
            startingPrice = svc.starting_price;
          }
        }

        const orderCode = generateCode(orderCategory === 'phone_service' ? 'SRV' : 'WEB');
        const orderRes = db
          .prepare(
            `INSERT INTO orders (
              order_code, customer_id, order_category, service_id, status,
              device_brand, device_model, problem_description, preferred_contact, total_amount
            ) VALUES (?, ?, ?, ?, 'new', ?, ?, ?, ?, ?)`
          )
          .run(
            orderCode,
            customerId,
            orderCategory,
            resolvedServiceId,
            deviceBrand,
            deviceModel,
            problemDescription,
            preferredContact,
            startingPrice
          );

        const orderId = Number(orderRes.lastInsertRowid);
        db.prepare(
          `INSERT INTO order_items (order_id, product_id, item_name, quantity, unit_price, line_total)
           VALUES (?, NULL, ?, 1, ?, ?)`
        ).run(orderId, serviceTitle, startingPrice, startingPrice);

        db.prepare(
          `INSERT INTO transactions (order_id, amount, currency, payment_method, status) VALUES (?, ?, 'USD', 'pending', 'pending')`
        ).run(orderId, startingPrice);

        const deviceSuffix =
          deviceBrand || deviceModel ? ` (${[deviceBrand, deviceModel].filter(Boolean).join(' ')})` : '';
        requestedItemLabel = `${serviceTitle}${deviceSuffix}`;
        return { orderId, orderCode, requestedItemLabel };
      }
    });

    const created = createOrderTx();
    const submittedAt = new Date().toISOString();

    const tgResult = await sendTelegramNotification({
      orderCode: created.orderCode,
      customerName,
      phone,
      orderCategory,
      requestedItem: created.requestedItemLabel,
      description: problemDescription || 'No additional notes',
      submittedAt,
    });

    if (tgResult.sent) {
      db.prepare(`UPDATE orders SET telegram_notified = 1 WHERE id = ?`).run(created.orderId);
    }

    res.status(201).json({
      orderId: created.orderId,
      orderCode: created.orderCode,
      telegramNotified: tgResult.sent,
      telegramNote: tgResult.reason || null,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Order failed';
    if (msg === 'EMPTY_CART') {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }
    if (msg === 'INVALID_CART_ITEM' || msg === 'PRODUCT_NOT_FOUND') {
      res.status(400).json({ error: 'One or more cart items are invalid or unavailable.' });
      return;
    }
    if (msg.startsWith('INSUFFICIENT_STOCK:')) {
      res.status(409).json({ error: `Insufficient stock for ${msg.split(':')[1]}` });
      return;
    }
    console.error('Order creation error:', err);
    res.status(500).json({ error: 'Failed to record order. Please try again.' });
  }
});

// Phone Trade-In Submission
app.post('/api/trade', rateLimit(15, 60_000), upload.array('photos', 4), async (req, res) => {
  try {
    const customerName = cleanString(req.body.customerName, 120);
    const phone = cleanString(req.body.phone, 40);
    const preferredContact = cleanString(req.body.preferredContact, 30) || 'telegram';
    const deviceModel = cleanString(req.body.deviceModel, 120);
    const storageCapacity = cleanString(req.body.storageCapacity, 40);
    const conditionGrade = cleanString(req.body.conditionGrade, 40);
    const askingPrice = Number(req.body.askingPrice);
    const description = cleanString(req.body.description, 2000);
    const imeiAcknowledged =
      req.body.imeiAcknowledged === true || req.body.imeiAcknowledged === 'true';

    if (!customerName || customerName.length < 2) {
      res.status(400).json({ error: 'Name is required.' });
      return;
    }
    if (!phone || phone.replace(/\D/g, '').length < 7) {
      res.status(400).json({ error: 'A valid phone number is required.' });
      return;
    }
    if (!deviceModel || !storageCapacity || !conditionGrade) {
      res.status(400).json({ error: 'Device model, storage capacity, and condition are required.' });
      return;
    }
    if (Number.isNaN(askingPrice) || askingPrice < 0) {
      res.status(400).json({ error: 'Valid asking price is required.' });
      return;
    }
    if (!imeiAcknowledged) {
      res.status(400).json({
        error: 'You must confirm IMEI and legal ownership verification before submitting.',
      });
      return;
    }

    const uploadedFiles = Array.isArray(req.files) ? req.files : [];
    const photoUrls = uploadedFiles.map((f) => `/uploads/${f.filename}`);
    const submissionCode = generateCode('TRD');

    const insertRes = db
      .prepare(
        `INSERT INTO trade_submissions (
          submission_code, customer_name, phone, preferred_contact,
          device_model, storage_capacity, condition_grade, asking_price,
          description, photo_urls, imei_acknowledged
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
      )
      .run(
        submissionCode,
        customerName,
        phone,
        preferredContact,
        deviceModel,
        storageCapacity,
        conditionGrade,
        askingPrice,
        description,
        JSON.stringify(photoUrls)
      );

    const tgResult = await sendTelegramNotification({
      orderCode: submissionCode,
      customerName,
      phone,
      orderCategory: 'Phone Trade Submission',
      requestedItem: `${deviceModel} · ${storageCapacity} · ${conditionGrade} · $${askingPrice}`,
      description: description || 'No additional notes',
      submittedAt: new Date().toISOString(),
    });

    if (tgResult.sent) {
      db.prepare(`UPDATE trade_submissions SET telegram_notified = 1 WHERE id = ?`).run(
        insertRes.lastInsertRowid
      );
    }

    res.status(201).json({
      submissionCode,
      telegramNotified: tgResult.sent,
    });
  } catch (err) {
    console.error('Trade submission error:', err);
    res.status(500).json({ error: 'Failed to submit trade request.' });
  }
});

// Public Contact Form
app.post('/api/contact', rateLimit(15, 60_000), async (req, res) => {
  try {
    const fullName = cleanString(req.body.fullName, 120);
    const phone = cleanString(req.body.phone, 40);
    const email = cleanString(req.body.email, 140);
    const subject = cleanString(req.body.subject, 160);
    const message = cleanString(req.body.message, 2500);

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ error: 'Name is required.' });
      return;
    }
    if (!phone || phone.replace(/\D/g, '').length < 7) {
      res.status(400).json({ error: 'Valid phone number is required.' });
      return;
    }
    if (!message || message.length < 5) {
      res.status(400).json({ error: 'Please write a short message.' });
      return;
    }

    const resMsg = db
      .prepare(
        `INSERT INTO contact_messages (full_name, phone, email, subject, message) VALUES (?, ?, ?, ?, ?)`
      )
      .run(fullName, phone, email, subject, message);

    const tgResult = await sendTelegramNotification({
      orderCode: `MSG-${resMsg.lastInsertRowid}`,
      customerName: fullName,
      phone,
      orderCategory: 'Contact Message',
      requestedItem: subject || 'General Inquiry',
      description: message,
      submittedAt: new Date().toISOString(),
    });

    if (tgResult.sent) {
      db.prepare(`UPDATE contact_messages SET telegram_notified = 1 WHERE id = ?`).run(
        resMsg.lastInsertRowid
      );
    }

    res.status(201).json({ ok: true, telegramNotified: tgResult.sent });
  } catch (err) {
    console.error('Contact error:', err);
    res.status(500).json({ error: 'Failed to send message.' });
  }
});

// Public Customer Review Submission (moderated by admin)
app.post('/api/reviews', rateLimit(10, 60_000), (req, res) => {
  const authorName = cleanString(req.body.authorName, 100);
  const serviceArea = cleanString(req.body.serviceArea, 80);
  const orderCode = cleanString(req.body.orderCode, 40);
  const comment = cleanString(req.body.comment, 1000);

  if (!authorName || authorName.length < 2 || !comment || comment.length < 8) {
    res.status(400).json({ error: 'Please enter your name and feedback (at least 8 characters).' });
    return;
  }

  db.prepare(
    `INSERT INTO customer_reviews (author_name, service_area, order_code, comment, is_approved)
     VALUES (?, ?, ?, ?, 0)`
  ).run(authorName, serviceArea || 'General', orderCode, comment);

  res.status(201).json({ ok: true });
});

// ==========================================
// ADMIN AUTH ROUTES
// ==========================================

app.get('/api/auth/status', (_req, res) => {
  const adminCount = (
    db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'admin'`
      )
      .get() as { cnt: number }
  ).cnt;

  res.json({
    needsSetup: adminCount === 0,
    envPasscodeConfigured: Boolean(process.env.ADMIN_SETUP_PASSCODE?.trim()),
  });
});

app.post('/api/auth/setup', rateLimit(10, 60_000), (req, res) => {
  const adminRole = db.prepare(`SELECT id FROM roles WHERE name = 'admin'`).get() as { id: number };
  const existingAdmins = (
    db.prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role_id = ?`).get(adminRole.id) as {
      cnt: number;
    }
  ).cnt;

  if (existingAdmins > 0) {
    res.status(403).json({ error: 'Administrator account has already been configured.' });
    return;
  }

  const configuredPasscode = process.env.ADMIN_SETUP_PASSCODE?.trim();
  if (configuredPasscode) {
    const providedPasscode = cleanString(req.body.setupPasscode, 128);
    if (providedPasscode !== configuredPasscode) {
      res.status(403).json({ error: 'Invalid setup passcode.' });
      return;
    }
  }

  const name = cleanString(req.body.name, 100);
  const email = cleanString(req.body.email, 140).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!name || name.length < 2) {
    res.status(400).json({ error: 'Full name is required.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Valid email address is required.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const passwordHash = hashPassword(password);
  const insertRes = db
    .prepare(`INSERT INTO users (role_id, name, email, password_hash) VALUES (?, ?, ?, ?)`)
    .run(adminRole.id, name, email, passwordHash);

  const userId = Number(insertRes.lastInsertRowid);
  const session = createSession(userId);

  res.status(201).json({
    token: session.token,
    expiresAt: session.expiresAt,
    user: { id: userId, name, email, role: 'admin' },
  });
});

app.post('/api/auth/login', rateLimit(15, 60_000), (req, res) => {
  const email = cleanString(req.body.email, 140).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.password_hash, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.email = ?`
    )
    .get(email) as
    | { id: number; name: string; email: string; password_hash: string; role: string }
    | undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const session = createSession(user.id);
  res.json({
    token: session.token,
    expiresAt: session.expiresAt,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

app.post('/api/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    deleteSession(authHeader.slice('Bearer '.length).trim());
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAdmin, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.adminUser });
});

// ==========================================
// PROTECTED ADMIN ROUTES
// ==========================================

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const totalOrders = (db.prepare(`SELECT COUNT(*) AS cnt FROM orders`).get() as { cnt: number }).cnt;
  const pendingOrders = (
    db
      .prepare(`SELECT COUNT(*) AS cnt FROM orders WHERE status IN ('new', 'confirmed', 'in_progress')`)
      .get() as { cnt: number }
  ).cnt;
  const completedOrders = (
    db.prepare(`SELECT COUNT(*) AS cnt FROM orders WHERE status = 'completed'`).get() as { cnt: number }
  ).cnt;
  const totalProducts = (db.prepare(`SELECT COUNT(*) AS cnt FROM products`).get() as { cnt: number }).cnt;
  const totalPortfolio = (
    db.prepare(`SELECT COUNT(*) AS cnt FROM portfolio_projects`).get() as { cnt: number }
  ).cnt;
  const totalTrades = (
    db.prepare(`SELECT COUNT(*) AS cnt FROM trade_submissions`).get() as { cnt: number }
  ).cnt;
  const unreadMessages = (
    db.prepare(`SELECT COUNT(*) AS cnt FROM contact_messages WHERE status = 'new'`).get() as {
      cnt: number;
    }
  ).cnt;
  const recordedRevenue = (
    db
      .prepare(`SELECT COALESCE(SUM(amount), 0) AS total FROM transactions WHERE status = 'paid'`)
      .get() as { total: number }
  ).total;

  const recentOrders = db
    .prepare(
      `SELECT o.*, c.full_name AS customer_name, c.phone AS customer_phone
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       ORDER BY o.id DESC LIMIT 8`
    )
    .all();

  res.json({
    totalOrders,
    pendingOrders,
    completedOrders,
    totalProducts,
    totalPortfolio,
    totalTrades,
    unreadMessages,
    recordedRevenue,
    recentOrders,
  });
});

app.get('/api/admin/orders', requireAdmin, (req, res) => {
  const status = cleanString(req.query.status, 30);
  const search = cleanString(req.query.search, 120);

  const conditions: string[] = ['1=1'];
  const params: unknown[] = [];

  if (status && status !== 'all') {
    conditions.push('o.status = ?');
    params.push(status);
  }

  if (search) {
    conditions.push(
      `(o.order_code LIKE ? OR c.full_name LIKE ? OR c.phone LIKE ? OR o.device_model LIKE ?)`
    );
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }

  const orders = db
    .prepare(
      `SELECT o.*, c.full_name AS customer_name, c.phone AS customer_phone,
              t.status AS payment_status, t.amount AS payment_amount
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       LEFT JOIN transactions t ON t.order_id = o.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY o.id DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  const getItems = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`);
  const enriched = orders.map((ord) => ({
    ...ord,
    items: getItems.all(ord.id),
  }));

  res.json(enriched);
});

app.patch('/api/admin/orders/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid order ID' });
    return;
  }

  const status = cleanString(req.body.status, 30);
  const internalNotes = cleanString(req.body.internalNotes, 2000);
  const paymentStatus = cleanString(req.body.paymentStatus, 20);
  const paymentAmount =
    req.body.paymentAmount !== undefined ? Number(req.body.paymentAmount) : undefined;

  if (status && !['new', 'confirmed', 'in_progress', 'completed', 'cancelled'].includes(status)) {
    res.status(400).json({ error: 'Invalid status value' });
    return;
  }

  const existing = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(id) as
    | { id: number; status: string; internal_notes: string; total_amount: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  const nextStatus = status || existing.status;
  const nextNotes = req.body.internalNotes !== undefined ? internalNotes : existing.internal_notes;
  const nextTotal =
    paymentAmount !== undefined && !Number.isNaN(paymentAmount) && paymentAmount >= 0
      ? paymentAmount
      : existing.total_amount;

  db.prepare(
    `UPDATE orders SET status = ?, internal_notes = ?, total_amount = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(nextStatus, nextNotes, nextTotal, id);

  if (paymentStatus && ['pending', 'paid', 'refunded'].includes(paymentStatus)) {
    const tx = db.prepare(`SELECT id FROM transactions WHERE order_id = ?`).get(id) as
      | { id: number }
      | undefined;
    if (tx) {
      db.prepare(
        `UPDATE transactions SET status = ?, amount = ?, recorded_by = ? WHERE id = ?`
      ).run(paymentStatus, nextTotal, req.adminUser?.id ?? null, tx.id);
    } else {
      db.prepare(
        `INSERT INTO transactions (order_id, amount, currency, payment_method, status, recorded_by)
         VALUES (?, ?, 'USD', 'manual', ?, ?)`
      ).run(id, nextTotal, paymentStatus, req.adminUser?.id ?? null);
    }
  }

  res.json({ ok: true });
});

// Admin Upload
app.post('/api/admin/upload', requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No valid image uploaded.' });
    return;
  }
  res.json({ url: `/uploads/${req.file.filename}` });
});

// Admin Products CRUD
app.get('/api/admin/products', requireAdmin, (_req, res) => {
  const products = db
    .prepare(
      `SELECT p.*, c.slug AS category_slug, c.name_en AS category_en, c.name_uz AS category_uz, c.name_ru AS category_ru
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ORDER BY p.id DESC`
    )
    .all();
  const categories = db.prepare(`SELECT * FROM categories ORDER BY sort_order ASC`).all();
  res.json({ products, categories });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const categoryId = Number(req.body.categoryId);
  const nameUz = cleanString(req.body.nameUz, 160);
  const nameRu = cleanString(req.body.nameRu, 160) || nameUz;
  const nameEn = cleanString(req.body.nameEn, 160) || nameUz;
  const descriptionUz = cleanString(req.body.descriptionUz, 1500);
  const descriptionRu = cleanString(req.body.descriptionRu, 1500) || descriptionUz;
  const descriptionEn = cleanString(req.body.descriptionEn, 1500) || descriptionUz;
  const price = Number(req.body.price);
  const stockQuantity = Math.max(0, Math.floor(Number(req.body.stockQuantity) || 0));
  const isFeatured = req.body.isFeatured ? 1 : 0;
  const isActive = req.body.isActive !== false ? 1 : 0;
  const imageUrl = cleanString(req.body.imageUrl, 400);

  if (!categoryId || !nameUz || Number.isNaN(price) || price < 0) {
    res.status(400).json({ error: 'Category, name, and valid price are required.' });
    return;
  }
  if (!isValidHttpUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid image URL.' });
    return;
  }

  const slug = `${nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomBytes(2).toString('hex')}`;
  const result = db
    .prepare(
      `INSERT INTO products (
        category_id, slug, name_uz, name_ru, name_en,
        description_uz, description_ru, description_en,
        price, stock_quantity, is_featured, is_active, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      categoryId,
      slug,
      nameUz,
      nameRu,
      nameEn,
      descriptionUz,
      descriptionRu,
      descriptionEn,
      price,
      stockQuantity,
      isFeatured,
      isActive,
      imageUrl
    );

  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const categoryId = Number(req.body.categoryId);
  const nameUz = cleanString(req.body.nameUz, 160);
  const nameRu = cleanString(req.body.nameRu, 160) || nameUz;
  const nameEn = cleanString(req.body.nameEn, 160) || nameUz;
  const descriptionUz = cleanString(req.body.descriptionUz, 1500);
  const descriptionRu = cleanString(req.body.descriptionRu, 1500) || descriptionUz;
  const descriptionEn = cleanString(req.body.descriptionEn, 1500) || descriptionUz;
  const price = Number(req.body.price);
  const stockQuantity = Math.max(0, Math.floor(Number(req.body.stockQuantity) || 0));
  const isFeatured = req.body.isFeatured ? 1 : 0;
  const isActive = req.body.isActive !== false ? 1 : 0;
  const imageUrl = cleanString(req.body.imageUrl, 400);

  if (!id || !categoryId || !nameUz || Number.isNaN(price) || price < 0) {
    res.status(400).json({ error: 'Invalid product fields.' });
    return;
  }
  if (!isValidHttpUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid image URL.' });
    return;
  }

  db.prepare(
    `UPDATE products SET
      category_id = ?, name_uz = ?, name_ru = ?, name_en = ?,
      description_uz = ?, description_ru = ?, description_en = ?,
      price = ?, stock_quantity = ?, is_featured = ?, is_active = ?, image_url = ?,
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    categoryId,
    nameUz,
    nameRu,
    nameEn,
    descriptionUz,
    descriptionRu,
    descriptionEn,
    price,
    stockQuantity,
    isFeatured,
    isActive,
    imageUrl,
    id
  );

  res.json({ ok: true });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  db.prepare(`DELETE FROM products WHERE id = ?`).run(id);
  res.json({ ok: true });
});

// Admin Services CRUD
app.get('/api/admin/services', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(`SELECT * FROM services ORDER BY service_type ASC, sort_order ASC, id DESC`)
    .all();
  res.json(rows);
});

app.post('/api/admin/services', requireAdmin, (req, res) => {
  const serviceType = cleanString(req.body.serviceType, 30);
  const titleUz = cleanString(req.body.titleUz, 160);
  const titleRu = cleanString(req.body.titleRu, 160) || titleUz;
  const titleEn = cleanString(req.body.titleEn, 160) || titleUz;
  const descriptionUz = cleanString(req.body.descriptionUz, 1500);
  const descriptionRu = cleanString(req.body.descriptionRu, 1500) || descriptionUz;
  const descriptionEn = cleanString(req.body.descriptionEn, 1500) || descriptionUz;
  const startingPrice = Number(req.body.startingPrice) || 0;
  const estimatedTimeUz = cleanString(req.body.estimatedTimeUz, 80);
  const estimatedTimeRu = cleanString(req.body.estimatedTimeRu, 80) || estimatedTimeUz;
  const estimatedTimeEn = cleanString(req.body.estimatedTimeEn, 80) || estimatedTimeUz;
  const imageUrl = cleanString(req.body.imageUrl, 400);
  const isActive = req.body.isActive !== false ? 1 : 0;

  if (!['phone_service', 'web_studio'].includes(serviceType) || !titleUz) {
    res.status(400).json({ error: 'Service type and title are required.' });
    return;
  }

  const slug = `${titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomBytes(2).toString('hex')}`;
  const result = db
    .prepare(
      `INSERT INTO services (
        service_type, slug, title_uz, title_ru, title_en,
        description_uz, description_ru, description_en,
        starting_price, estimated_time_uz, estimated_time_ru, estimated_time_en,
        image_url, is_active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 99)`
    )
    .run(
      serviceType,
      slug,
      titleUz,
      titleRu,
      titleEn,
      descriptionUz,
      descriptionRu,
      descriptionEn,
      Math.max(0, startingPrice),
      estimatedTimeUz,
      estimatedTimeRu,
      estimatedTimeEn,
      imageUrl,
      isActive
    );

  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.put('/api/admin/services/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const titleUz = cleanString(req.body.titleUz, 160);
  const titleRu = cleanString(req.body.titleRu, 160) || titleUz;
  const titleEn = cleanString(req.body.titleEn, 160) || titleUz;
  const descriptionUz = cleanString(req.body.descriptionUz, 1500);
  const descriptionRu = cleanString(req.body.descriptionRu, 1500) || descriptionUz;
  const descriptionEn = cleanString(req.body.descriptionEn, 1500) || descriptionUz;
  const startingPrice = Math.max(0, Number(req.body.startingPrice) || 0);
  const estimatedTimeUz = cleanString(req.body.estimatedTimeUz, 80);
  const estimatedTimeRu = cleanString(req.body.estimatedTimeRu, 80) || estimatedTimeUz;
  const estimatedTimeEn = cleanString(req.body.estimatedTimeEn, 80) || estimatedTimeUz;
  const isActive = req.body.isActive ? 1 : 0;

  if (!id || !titleUz) {
    res.status(400).json({ error: 'Invalid service data.' });
    return;
  }

  db.prepare(
    `UPDATE services SET
      title_uz = ?, title_ru = ?, title_en = ?,
      description_uz = ?, description_ru = ?, description_en = ?,
      starting_price = ?, estimated_time_uz = ?, estimated_time_ru = ?, estimated_time_en = ?,
      is_active = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    titleUz,
    titleRu,
    titleEn,
    descriptionUz,
    descriptionRu,
    descriptionEn,
    startingPrice,
    estimatedTimeUz,
    estimatedTimeRu,
    estimatedTimeEn,
    isActive,
    id
  );

  res.json({ ok: true });
});

app.delete('/api/admin/services/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  db.prepare(`DELETE FROM services WHERE id = ?`).run(id);
  res.json({ ok: true });
});

// Admin Portfolio CRUD
app.get('/api/admin/portfolio', requireAdmin, (_req, res) => {
  const rows = db.prepare(`SELECT * FROM portfolio_projects ORDER BY id DESC`).all();
  res.json(rows);
});

app.post('/api/admin/portfolio', requireAdmin, (req, res) => {
  const titleUz = cleanString(req.body.titleUz, 160);
  const titleRu = cleanString(req.body.titleRu, 160) || titleUz;
  const titleEn = cleanString(req.body.titleEn, 160) || titleUz;
  const category = cleanString(req.body.category, 60) || 'Business';
  const descriptionUz = cleanString(req.body.descriptionUz, 1500);
  const descriptionRu = cleanString(req.body.descriptionRu, 1500) || descriptionUz;
  const descriptionEn = cleanString(req.body.descriptionEn, 1500) || descriptionUz;
  const technologies = Array.isArray(req.body.technologies)
    ? req.body.technologies.map((t: unknown) => cleanString(t, 40)).filter(Boolean)
    : [];
  const liveUrl = cleanString(req.body.liveUrl, 400);
  const imageUrl = cleanString(req.body.imageUrl, 400);
  const status = ['Live', 'In Development', 'Case Study'].includes(req.body.status)
    ? req.body.status
    : 'Live';
  const isFeatured = req.body.isFeatured ? 1 : 0;

  if (!titleUz) {
    res.status(400).json({ error: 'Project title is required.' });
    return;
  }
  if (!isValidHttpUrl(liveUrl) || !isValidHttpUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid URL format.' });
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO portfolio_projects (
        title_uz, title_ru, title_en, category,
        description_uz, description_ru, description_en,
        technologies, live_url, image_url, status, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      titleUz,
      titleRu,
      titleEn,
      category,
      descriptionUz,
      descriptionRu,
      descriptionEn,
      JSON.stringify(technologies),
      liveUrl,
      imageUrl,
      status,
      isFeatured
    );

  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.put('/api/admin/portfolio/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const titleUz = cleanString(req.body.titleUz, 160);
  const titleRu = cleanString(req.body.titleRu, 160) || titleUz;
  const titleEn = cleanString(req.body.titleEn, 160) || titleUz;
  const category = cleanString(req.body.category, 60) || 'Business';
  const descriptionUz = cleanString(req.body.descriptionUz, 1500);
  const descriptionRu = cleanString(req.body.descriptionRu, 1500) || descriptionUz;
  const descriptionEn = cleanString(req.body.descriptionEn, 1500) || descriptionUz;
  const technologies = Array.isArray(req.body.technologies)
    ? req.body.technologies.map((t: unknown) => cleanString(t, 40)).filter(Boolean)
    : [];
  const liveUrl = cleanString(req.body.liveUrl, 400);
  const imageUrl = cleanString(req.body.imageUrl, 400);
  const status = ['Live', 'In Development', 'Case Study'].includes(req.body.status)
    ? req.body.status
    : 'Live';
  const isFeatured = req.body.isFeatured ? 1 : 0;

  if (!id || !titleUz) {
    res.status(400).json({ error: 'Invalid project fields.' });
    return;
  }
  if (!isValidHttpUrl(liveUrl) || !isValidHttpUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid URL format.' });
    return;
  }

  db.prepare(
    `UPDATE portfolio_projects SET
      title_uz = ?, title_ru = ?, title_en = ?, category = ?,
      description_uz = ?, description_ru = ?, description_en = ?,
      technologies = ?, live_url = ?, image_url = ?, status = ?, is_featured = ?,
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    titleUz,
    titleRu,
    titleEn,
    category,
    descriptionUz,
    descriptionRu,
    descriptionEn,
    JSON.stringify(technologies),
    liveUrl,
    imageUrl,
    status,
    isFeatured,
    id
  );

  res.json({ ok: true });
});

app.delete('/api/admin/portfolio/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  db.prepare(`DELETE FROM portfolio_projects WHERE id = ?`).run(id);
  res.json({ ok: true });
});

// Admin Trades, Contact Messages & Reviews
app.get('/api/admin/trades', requireAdmin, (_req, res) => {
  const rows = db.prepare(`SELECT * FROM trade_submissions ORDER BY id DESC`).all();
  res.json(rows);
});

app.patch('/api/admin/trades/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const status = cleanString(req.body.status, 30);
  const internalNotes = cleanString(req.body.internalNotes, 1500);
  if (!['new', 'reviewing', 'approved', 'declined'].includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  db.prepare(`UPDATE trade_submissions SET status = ?, internal_notes = ? WHERE id = ?`).run(
    status,
    internalNotes,
    id
  );
  res.json({ ok: true });
});

app.get('/api/admin/messages', requireAdmin, (_req, res) => {
  const rows = db.prepare(`SELECT * FROM contact_messages ORDER BY id DESC`).all();
  res.json(rows);
});

app.patch('/api/admin/messages/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const status = cleanString(req.body.status, 30);
  if (!['new', 'replied', 'archived'].includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  db.prepare(`UPDATE contact_messages SET status = ? WHERE id = ?`).run(status, id);
  res.json({ ok: true });
});

app.get('/api/admin/reviews', requireAdmin, (_req, res) => {
  const rows = db.prepare(`SELECT * FROM customer_reviews ORDER BY id DESC`).all();
  res.json(rows);
});

app.patch('/api/admin/reviews/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const isApproved = req.body.isApproved ? 1 : 0;
  db.prepare(`UPDATE customer_reviews SET is_approved = ? WHERE id = ?`).run(isApproved, id);
  res.json({ ok: true });
});

app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  db.prepare(`DELETE FROM customer_reviews WHERE id = ?`).run(id);
  res.json({ ok: true });
});

// Admin Site Settings
app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  const rows = db.prepare(`SELECT setting_key, setting_value FROM site_settings`).all() as Array<{
    setting_key: string;
    setting_value: string;
  }>;
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[r.setting_key] = r.setting_value;
  }
  res.json({
    settings: map,
    telegramBotConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
  });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const allowedKeys = [
    'business_name',
    'slogan_uz',
    'slogan_ru',
    'slogan_en',
    'hero_headline_uz',
    'hero_headline_ru',
    'hero_headline_en',
    'phone_number',
    'telegram_url',
    'instagram_url',
    'working_hours_uz',
    'working_hours_ru',
    'working_hours_en',
    'location_uz',
    'location_ru',
    'location_en',
    'telegram_chat_id',
    'default_language',
  ];

  const payload = req.body.settings || {};
  const upsert = db.prepare(
    `INSERT INTO site_settings (setting_key, setting_value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = datetime('now')`
  );

  const tx = db.transaction(() => {
    for (const key of allowedKeys) {
      if (typeof payload[key] === 'string') {
        let val = payload[key].trim().slice(0, 500);
        if ((key === 'telegram_url' || key === 'instagram_url') && val && !isValidHttpUrl(val)) {
          throw new Error(`INVALID_URL:${key}`);
        }
        upsert.run(key, val);
      }
    }
  });

  try {
    tx();
    res.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.startsWith('INVALID_URL:')) {
      res.status(400).json({ error: `Invalid URL provided for ${msg.split(':')[1]}` });
      return;
    }
    res.status(500).json({ error: 'Failed to save settings.' });
  }
});

// Error handler for multer / unexpected API errors
app.use('/api', (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = err instanceof Error ? err.message : 'Server error';
  res.status(400).json({ error: message });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ISLOMJON TECH server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
