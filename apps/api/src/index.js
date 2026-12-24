const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
app.use(cors());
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
    if (!customerName?.trim()) return res.status(400).json({ error: 'Enter your name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'Your cart is empty. Add a product first.' });
    const lines = [];
    let totalCents = 0;
    for (const item of items) {
      const qty = Number(item?.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) return res.status(400).json({ error: 'Each quantity must be between 1 and 20.' });
      const product = await db.getProduct(String(item?.slug || ''));
      if (!product) return res.status(400).json({ error: `Unknown product: ${item?.slug}` });
      lines.push({ slug: product.slug, name: product.name, quantity: qty, priceCents: product.priceCents });
      totalCents += product.priceCents * qty;
    }
    const order = await db.createOrder({ customerName: customerName.trim(), email, items: lines, totalCents });
    res.status(201).json({ order: { id: order.id, totalCents, items: lines, demo: true } });
  } catch (e) { next(e); }
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Something went wrong. Try again.' }); });

const port = Number(process.env.PORT || 4000);
db.init()
  .then((usingDb) => app.listen(port, () => console.log(`API on :${port} (${usingDb ? 'Postgres' : 'in-memory fallback, set DATABASE_URL for Postgres'})`)))
  .catch((err) => { console.error('Database init failed', err); process.exit(1); });
