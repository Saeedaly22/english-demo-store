const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/index');

let server, base;
before(async () => { await new Promise((r) => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => server.close());

const post = (body, raw) => fetch(`${base}/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: raw ?? JSON.stringify(body) });
const valid = { customerName: 'Test User', email: 'test@example.com', items: [{ slug: 'oak-serving-board', quantity: 2 }] };

test('health and products', async () => {
  assert.equal((await fetch(`${base}/health`)).status, 200);
  const { products } = await (await fetch(`${base}/products`)).json();
  assert.equal(products.length, 8);
});
test('product by slug and 404', async () => {
  assert.equal((await fetch(`${base}/products/brass-table-lamp`)).status, 200);
  assert.equal((await fetch(`${base}/products/nope`)).status, 404);
  const r = await fetch(`${base}/unknown`);
  assert.equal(r.status, 404);
  assert.match(r.headers.get('content-type'), /json/);
});
test('valid order is priced server-side, ignoring tampered price', async () => {
  const r = await post({ ...valid, items: [{ slug: 'oak-serving-board', quantity: 2, priceCents: 1 }] });
  assert.equal(r.status, 201);
  assert.equal((await r.json()).order.totalCents, 9600);
});
test('invalid payloads return 400, not 500', async () => {
  for (const body of [
    { ...valid, items: [] },
    { ...valid, customerName: 123 },
    { ...valid, customerName: '   ' },
    { ...valid, email: 'not-an-email' },
    { ...valid, items: [{ slug: 'oak-serving-board', quantity: 0 }] },
    { ...valid, items: [{ slug: 'oak-serving-board', quantity: 1.5 }] },
    { ...valid, items: [{ slug: 'oak-serving-board', quantity: '2' }] },
    { ...valid, items: [{ slug: 'unknown', quantity: 1 }] },
    { ...valid, items: [{ slug: 'oak-serving-board', quantity: 20 }, { slug: 'oak-serving-board', quantity: 20 }] },
  ]) assert.equal((await post(body)).status, 400, JSON.stringify(body));
  assert.equal((await post(null, '{bad json')).status, 400);
});
test('CORS does not allow arbitrary origins', async () => {
  const r = await fetch(`${base}/products`, { headers: { Origin: 'https://evil.example' } });
  assert.notEqual(r.headers.get('access-control-allow-origin'), '*');
  assert.notEqual(r.headers.get('access-control-allow-origin'), 'https://evil.example');
});
