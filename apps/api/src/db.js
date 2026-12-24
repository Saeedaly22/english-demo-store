const { Pool } = require('pg');
const { products } = require('./seed-data');

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined })
  : null;

async function init() {
  if (!pool) return false;
  await pool.query(`CREATE TABLE IF NOT EXISTS products (
    slug TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
    price_cents INT NOT NULL, blurb TEXT NOT NULL, hue INT NOT NULL, shape TEXT NOT NULL)`);
  await pool.query(`CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY, customer_name TEXT NOT NULL, email TEXT NOT NULL,
    items JSONB NOT NULL, total_cents INT NOT NULL, created_at TIMESTAMPTZ DEFAULT now())`);
  for (const p of products) {
    await pool.query(
      `INSERT INTO products (slug,name,category,price_cents,blurb,hue,shape) VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (slug) DO UPDATE SET name=$2,category=$3,price_cents=$4,blurb=$5,hue=$6,shape=$7`,
      [p.slug, p.name, p.category, p.priceCents, p.blurb, p.hue, p.shape]);
  }
  return true;
}

const row = (r) => ({ slug: r.slug, name: r.name, category: r.category, priceCents: r.price_cents, blurb: r.blurb, hue: r.hue, shape: r.shape });

async function listProducts() {
  if (!pool) return products;
  const { rows } = await pool.query('SELECT * FROM products ORDER BY name');
  return rows.map(row);
}
async function getProduct(slug) {
  if (!pool) return products.find((p) => p.slug === slug) || null;
  const { rows } = await pool.query('SELECT * FROM products WHERE slug=$1', [slug]);
  return rows[0] ? row(rows[0]) : null;
}
const memoryOrders = [];
async function createOrder(order) {
  if (!pool) { const saved = { id: memoryOrders.length + 1, ...order }; memoryOrders.push(saved); return saved; }
  const { rows } = await pool.query(
    'INSERT INTO orders (customer_name,email,items,total_cents) VALUES ($1,$2,$3,$4) RETURNING id,total_cents',
    [order.customerName, order.email, JSON.stringify(order.items), order.totalCents]);
  return { id: rows[0].id, totalCents: rows[0].total_cents };
}

module.exports = { pool, init, listProducts, getProduct, createOrder };
