'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { API_URL, fallbackProducts, money, type Product } from '@/lib/products';

type Cart = Record<string, number>;

function ProductArt({ product }: { product: Product }) {
  const c = `hsl(${product.hue} 38% 42%)`, light = `hsl(${product.hue} 45% 82%)`;
  return (
    <svg viewBox="0 0 400 260" role="img" aria-label={product.name} className="h-full w-full">
      <rect width="400" height="260" fill={light} />
      <circle cx="330" cy="52" r="70" fill="#ffffff" opacity="0.35" />
      {product.shape === 'lamp' ? (<g fill={c}><path d="M170 60h60l22 62H148z" /><rect x="196" y="122" width="8" height="72" /><rect x="158" y="194" width="84" height="10" rx="5" /></g>)
      : product.shape === 'vase' ? (<g fill={c}><path d="M150 70h34l10 40c14 22 12 58-8 84h-38c-20-26-22-62-8-84z" /><path d="M238 96h26l8 30c10 18 8 44-6 62h-30c-14-18-16-44-6-62z" opacity="0.65" /></g>)
      : product.shape === 'table' ? (<g fill={c}><rect x="110" y="96" width="180" height="14" rx="4" /><rect x="128" y="110" width="12" height="92" /><rect x="260" y="110" width="12" height="92" /><rect x="128" y="168" width="144" height="9" opacity="0.6" /></g>)
      : product.shape === 'mug' ? (<g fill={c}><rect x="140" y="92" width="96" height="96" rx="12" /><path d="M236 112h18a26 26 0 0 1 0 52h-18v-18h16a8 8 0 0 0 0-16h-16z" /></g>)
      : product.shape === 'planter' ? (<g><g stroke={c} strokeWidth="7" strokeLinecap="round"><path d="M200 150V92" /><path d="M200 118c-26 2-40-12-44-34 24-2 40 10 44 34z" fill={c} stroke="none" /><path d="M200 104c24 2 38-10 42-32-22-2-38 10-42 32z" fill={c} stroke="none" opacity="0.65" /></g><path d="M146 150h108l-12 58h-84z" fill={c} /></g>)
      : (<g fill={c}><rect x="112" y="78" width="176" height="112" rx="14" /><rect x="112" y="78" width="176" height="30" rx="14" opacity="0.55" /><circle cx="200" cy="150" r="17" fill="#ffffff" opacity="0.75" /></g>)}
    </svg>
  );
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>(fallbackProducts);
  const [apiLive, setApiLive] = useState(false);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState<Cart>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [quick, setQuick] = useState<Product | null>(null);
  const [name, setName] = useState(''); const [email, setEmail] = useState('');
  const [status, setStatus] = useState(''); const [placing, setPlacing] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    fetch(`${API_URL}/products`).then((r) => r.json()).then((d) => { if (d.products?.length) { setProducts(d.products); setApiLive(true); } }).catch(() => {});
  }, []);
  useEffect(() => { if (cartOpen || quick) closeRef.current?.focus(); }, [cartOpen, quick]);

  const categories = useMemo(() => ['All', ...Array.from(new Set(products.map((p) => p.category)))], [products]);
  const visible = products.filter((p) => (category === 'All' || p.category === category) &&
    `${p.name} ${p.category} ${p.blurb}`.toLowerCase().includes(query.trim().toLowerCase()));
  const lines = Object.entries(cart).map(([slug, qty]) => ({ product: products.find((p) => p.slug === slug)!, qty })).filter((l) => l.product);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.product.priceCents, 0);
  const add = (slug: string) => setCart((c) => ({ ...c, [slug]: Math.min(20, (c[slug] || 0) + 1) }));
  const setQty = (slug: string, qty: number) => setCart((c) => { const n = { ...c }; if (qty < 1) delete n[slug]; else n[slug] = Math.min(20, qty); return n; });

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault(); setPlacing(true); setStatus('');
    try {
      const res = await fetch(`${API_URL}/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName: name, email, items: lines.map((l) => ({ slug: l.product.slug, quantity: l.qty })) }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Order failed.');
      setStatus(`Demo order #${data.order.id} placed for ${money(data.order.totalCents)}. No payment was taken — this is a concept store.`);
      setCart({});
    } catch (err) { setStatus(err instanceof Error ? `${err.message} Check the API is running, then try again.` : 'Order failed.'); }
    setPlacing(false);
  }

  return (
    <div>
      <p className="bg-forestdeep px-4 py-2 text-center text-sm text-white">Demo store — concept project. Orders are simulated, no payment is taken.</p>
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <span className="font-display text-2xl font-bold text-forest">Hearth &amp; Oak</span>
          <button onClick={() => setCartOpen(true)} className="rounded-md bg-forest px-4 py-2 font-medium text-white hover:bg-forestdeep" aria-label={`Open cart, ${count} items`}>
            Cart ({count})
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4">
        <section className="grid items-center gap-8 py-12 md:grid-cols-2">
          <div>
            <h1 className="font-display text-4xl leading-tight text-forestdeep md:text-5xl">Objects for a home that gets used every day.</h1>
            <p className="mt-4 max-w-prose text-lg text-ink/80">Kitchen, lighting and furniture pieces chosen for daily use, not display shelves. Browse the collection and place a demo order in under a minute.</p>
            <a href="#shop" className="mt-6 inline-block rounded-md bg-brass px-5 py-3 font-medium text-white hover:opacity-90">Shop the collection</a>
            <p className="mt-4 text-sm text-ink/70">{apiLive ? 'Live catalogue loaded from the Node.js API.' : 'Showing built-in catalogue (API offline fallback).'}</p>
          </div>
          <div className="overflow-hidden rounded-xl border border-line"><ProductArt product={products[3]} /></div>
        </section>

        <section id="shop" aria-labelledby="shop-heading" className="pb-16">
          <h2 id="shop-heading" className="font-display text-3xl text-forestdeep">Shop</h2>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {categories.map((c) => (
              <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c}
                className={`rounded-full border px-4 py-2 text-sm font-medium ${category === c ? 'border-forest bg-forest text-white' : 'border-line bg-paper hover:bg-mist'}`}>{c}</button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-sm">Search
              <input value={query} onChange={(e) => setQuery(e.target.value)} type="search" placeholder="lamp, oak, linen…"
                className="rounded-md border border-line px-3 py-2" />
            </label>
          </div>

          {visible.length === 0 ? (
            <div role="status" className="mt-10 rounded-lg bg-mist p-8 text-center">
              <p className="font-medium">Nothing matches that search.</p>
              <p className="mt-1 text-ink/75">Try a shorter word, or clear the category filter.</p>
              <button onClick={() => { setQuery(''); setCategory('All'); }} className="mt-4 rounded-md bg-forest px-4 py-2 text-white">Show all products</button>
            </div>
          ) : (
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {visible.map((p) => (
                <li key={p.slug} className="flex flex-col overflow-hidden rounded-lg border border-line bg-paper">
                  <button onClick={() => setQuick(p)} aria-label={`View ${p.name}`} className="block aspect-[20/13]"><ProductArt product={p} /></button>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-sm font-medium text-brass">{p.category}</p>
                    <h3 className="mt-1 font-display text-lg leading-snug">{p.name}</h3>
                    <p className="mt-1 flex-1 text-sm text-ink/75">{p.blurb}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-lg font-semibold">{money(p.priceCents)}</span>
                      <button onClick={() => add(p.slug)} className="rounded-md bg-forest px-3 py-2 text-sm font-medium text-white hover:bg-forestdeep">Add to cart</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mb-16 grid gap-6 rounded-xl bg-sage p-8 md:grid-cols-3">
          {[['Built to be used', 'Materials that handle daily wear: solid oak, stoneware, washed linen.'],
            ['Priced plainly', 'One price per product, shown before checkout. No surprise fees.'],
            ['Demo checkout', 'Place a simulated order to see the full flow end to end.']].map(([t, d]) => (
            <div key={t}><h3 className="font-display text-xl text-forestdeep">{t}</h3><p className="mt-2 text-ink/80">{d}</p></div>
          ))}
        </section>
      </main>

      <footer className="border-t border-line py-8 text-center text-sm text-ink/70">
        Hearth &amp; Oak is a fictional brand. Demo store built with Next.js, Node.js and Postgres.
      </footer>

      {quick && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-ink/60 p-4" role="dialog" aria-modal="true" aria-label={quick.name}
          onKeyDown={(e) => e.key === 'Escape' && setQuick(null)}>
          <div className="w-full max-w-lg overflow-hidden rounded-xl bg-paper">
            <div className="aspect-[20/13]"><ProductArt product={quick} /></div>
            <div className="p-6">
              <p className="text-sm font-medium text-brass">{quick.category}</p>
              <h2 className="mt-1 font-display text-2xl">{quick.name}</h2>
              <p className="mt-2 text-ink/80">{quick.blurb}</p>
              <div className="mt-5 flex items-center justify-between">
                <span className="text-xl font-semibold">{money(quick.priceCents)}</span>
                <div className="flex gap-2">
                  <button ref={closeRef} onClick={() => setQuick(null)} className="rounded-md border border-line px-4 py-2">Close</button>
                  <button onClick={() => { add(quick.slug); setQuick(null); setCartOpen(true); }} className="rounded-md bg-forest px-4 py-2 font-medium text-white">Add to cart</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {cartOpen && (
        <div className="fixed inset-0 z-30 bg-ink/60" role="dialog" aria-modal="true" aria-label="Cart" onKeyDown={(e) => e.key === 'Escape' && setCartOpen(false)}>
          <aside className="drawer absolute right-0 top-0 flex h-full w-full max-w-md flex-col overflow-y-auto bg-paper p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Your cart</h2>
              <button ref={closeRef} onClick={() => setCartOpen(false)} className="rounded-md border border-line px-3 py-2">Close cart</button>
            </div>
            {lines.length === 0 ? (
              <div role="status" className="mt-10 text-center">
                <p className="font-medium">Your cart is empty.</p>
                <p className="mt-1 text-ink/75">Add a product from the shop to see checkout here.</p>
                <button onClick={() => setCartOpen(false)} className="mt-4 rounded-md bg-forest px-4 py-2 text-white">Browse products</button>
              </div>
            ) : (
              <>
                <ul className="mt-6 space-y-4">
                  {lines.map(({ product: p, qty }) => (
                    <li key={p.slug} className="flex items-center justify-between gap-3 border-b border-line pb-4">
                      <div><p className="font-medium">{p.name}</p><p className="text-sm text-ink/70">{money(p.priceCents)} each</p></div>
                      <div className="flex items-center gap-2">
                        <button aria-label={`Remove one ${p.name}`} onClick={() => setQty(p.slug, qty - 1)} className="h-9 w-9 rounded-md border border-line">−</button>
                        <span aria-label="Quantity" className="w-6 text-center">{qty}</span>
                        <button aria-label={`Add one ${p.name}`} onClick={() => setQty(p.slug, qty + 1)} className="h-9 w-9 rounded-md border border-line">+</button>
                      </div>
                      <span className="w-20 text-right font-semibold">{money(p.priceCents * qty)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 flex justify-between text-lg font-semibold"><span>Total</span><span>{money(total)}</span></p>
                <form onSubmit={placeOrder} className="mt-6 space-y-3">
                  <h3 className="font-display text-xl">Demo checkout</h3>
                  <label className="block text-sm font-medium">Your name
                    <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-md border border-line px-3 py-2" autoComplete="name" /></label>
                  <label className="block text-sm font-medium">Email
                    <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-md border border-line px-3 py-2" autoComplete="email" /></label>
                  <button disabled={placing} className="w-full rounded-md bg-brass px-4 py-3 font-medium text-white disabled:opacity-60">
                    {placing ? 'Placing demo order…' : 'Place demo order'}
                  </button>
                  <p className="text-sm text-ink/70">No card needed. Nothing is charged or shipped.</p>
                </form>
              </>
            )}
            {status && <p role="status" className="mt-6 rounded-md bg-sage p-4 text-forestdeep">{status}</p>}
          </aside>
        </div>
      )}
    </div>
  );
}
