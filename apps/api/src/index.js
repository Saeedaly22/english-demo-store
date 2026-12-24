const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
app.disable('x-powered-by');
// Restrict browser origins; set CORS_ORIGIN=https://your-store.vercel.app in production.
// Requests without an Origin header (curl, health checks) are still allowed.
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000,http://127.0.0.1:3000')
  .split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({ origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)) }));
app.use(express.json({ limit: '64kb' }));

app.get('/health', (_req, res) => res.json({ ok: true, database: db.pool ? 'postgres' : 'in-memory fallback' }));

app.get('/products', async (_req, res, next) => {
  try { res.json({ products: await db.listProducts() }); } catch (e) { next(e); }
});

app.get('/products/:slug', async (req, res, next) => {
  try {
    const product = await db.getProduct(req.params.slug);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    res.json({ product });
  } catch (e) { next(e); }
});

app.post('/orders', async (req, res, next) => {
  try {
    const { customerName, email, items } = req.body || {};
    if (typeof customerName !== 'string' || !customerName.trim() || customerName.trim().length > 100)
      return res.status(400).json({ error: 'Enter your name (up to 100 characters).' });
    if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ error: 'Enter a valid email address.' });
    if (!Array.isArray(items) || items.length === 0)
      return res.status(400).json({ error: 'Your cart is empty. Add a product first.' });
    if (items.length > 50)
      return res.status(400).json({ error: 'Too many items in one order.' });
    // Merge duplicate slugs first so the per-product cap cannot be bypassed.
    const quantities = new Map();
    for (const item of items) {
      const qty = item?.quantity;
      if (!Number.isInteger(qty) || qty < 1 || qty > 20)
        return res.status(400).json({ error: 'Each quantity must be a whole number between 1 and 20.' });
      if (typeof item?.slug !== 'string' || !item.slug)
        return res.status(400).json({ error: 'Each item needs a product slug.' });
      quantities.set(item.slug, (quantities.get(item.slug) || 0) + qty);
    }
    const lines = [];
    let totalCents = 0;
    for (const [slug, qty] of quantities) {
      if (qty > 20) return res.status(400).json({ error: 'Each quantity must be between 1 and 20.' });
      const product = await db.getProduct(slug);
      if (!product) return res.status(400).json({ error: `Unknown product: ${slug}` });
      // Price always comes from the server catalogue, never from the request.
      lines.push({ slug: product.slug, name: product.name, quantity: qty, priceCents: product.priceCents });
      totalCents += product.priceCents * qty;
    }
    const order = await db.createOrder({ customerName: customerName.trim(), email, items: lines, totalCents });
    res.status(201).json({ order: { id: order.id, totalCents, items: lines, demo: true } });
  } catch (e) { next(e); }
});

app.use((_req, res) => res.status(404).json({ error: 'Not found.' }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed' || err.status === 400)
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  if (err.type === 'entity.too.large')
    return res.status(413).json({ error: 'Request body is too large.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Try again.' });
});

if (require.main === module) {
  const port = Number(process.env.PORT || 4000);
  db.init()
    .then((usingDb) => app.listen(port, () => console.log(`API on :${port} (${usingDb ? 'Postgres' : 'in-memory fallback, set DATABASE_URL for Postgres'})`)))
    .catch((err) => { console.error('Database init failed', err); process.exit(1); });
}

module.exports = app;
