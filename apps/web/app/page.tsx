'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { API_URL, fallbackProducts, money, type Product } from '@/lib/products';

type Cart = Record<string, number>;

const CART_STORAGE_KEY = 'haven-cart-v1';
const LEGACY_CART_STORAGE_KEY = 'hearth-oak-cart-v1';
const MAX_QTY = 20;
const catalogueSlugs = new Set(fallbackProducts.map((p) => p.slug));

/** Keep only known catalogue slugs with sane integer quantities. */
function sanitizeCart(value: unknown): Cart {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const cart: Cart = {};
  for (const [slug, qty] of Object.entries(value as Record<string, unknown>)) {
    if (!catalogueSlugs.has(slug)) continue;
    const n = typeof qty === 'number' ? Math.floor(qty) : NaN;
    if (Number.isFinite(n) && n >= 1) cart[slug] = Math.min(MAX_QTY, n);
  }
  return cart;
}

const photo = (slug: string) => `/images/${slug}.jpg`;

function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`reveal ${shown ? 'reveal-shown' : ''} ${className}`}>{children}</div>;
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>(fallbackProducts);
  const [apiLive, setApiLive] = useState(false);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState<Cart>({});
  const [cartLoaded, setCartLoaded] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [quick, setQuick] = useState<Product | null>(null);
  const [name, setName] = useState(''); const [email, setEmail] = useState('');
  const [status, setStatus] = useState(''); const [placing, setPlacing] = useState(false);
  const [formError, setFormError] = useState('');
  const [added, setAdded] = useState(''); const [subscribed, setSubscribed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Restore the cart after mount (initial render stays empty, matching SSR,
  // so hydration is safe), then persist every later change.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_CART_STORAGE_KEY);
      if (raw) setCart(sanitizeCart(JSON.parse(raw)));
      window.localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
    } catch { /* corrupted/blocked storage: start with an empty cart */ }
    setCartLoaded(true);
  }, []);
  useEffect(() => {
    if (!cartLoaded) return;
    try {
      if (Object.keys(cart).length === 0) window.localStorage.removeItem(CART_STORAGE_KEY);
      else window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch { /* storage unavailable: cart still works for this session */ }
  }, [cart, cartLoaded]);

  useEffect(() => {
    fetch(`${API_URL}/products`).then((r) => { if (!r.ok) throw new Error('API error'); return r.json(); }).then((d) => { if (d.products?.length) { setProducts(d.products); setApiLive(true); } }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!cartOpen && !quick) return;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setCartOpen(false); setQuick(null); return; }
      if (e.key !== 'Tab') return;
      const dialog = document.querySelector('[role="dialog"]');
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button, a[href], input, [tabindex]:not([tabindex="-1"])'))
        .filter((el) => !el.hasAttribute('disabled'));
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!dialog.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prevOverflow; };
  }, [cartOpen, quick]);

  const categories = useMemo(() => ['All', ...Array.from(new Set(products.map((p) => p.category)))], [products]);
  const visible = products.filter((p) => (category === 'All' || p.category === category) &&
    `${p.name} ${p.category} ${p.blurb}`.toLowerCase().includes(query.trim().toLowerCase()));
  const lines = Object.entries(cart).map(([slug, qty]) => ({ product: products.find((p) => p.slug === slug)!, qty })).filter((l) => l.product);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.product.priceCents, 0);
  const add = (slug: string) => { setCart((c) => ({ ...c, [slug]: Math.min(MAX_QTY, (c[slug] || 0) + 1) })); setAdded(slug); setTimeout(() => setAdded(''), 1400); };
  const setQty = (slug: string, qty: number) => setCart((c) => { const n = { ...c }; if (qty < 1) delete n[slug]; else n[slug] = Math.min(MAX_QTY, qty); return n; });

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) { setFormError('Enter your name so the demo order has someone to greet.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setFormError('That email looks incomplete — check it and try again.'); return; }
    setFormError(''); setPlacing(true); setStatus('');
    try {
      const res = await fetch(`${API_URL}/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName: name, email, items: lines.map((l) => ({ slug: l.product.slug, quantity: l.qty })) }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Order failed.');
      setStatus(`Thanks, ${name.trim()}. Demo order #${data.order.id} placed for ${money(data.order.totalCents)} (${count} item${count === 1 ? '' : 's'}). A confirmation would go to ${email.trim()} in a real store. No payment was taken — this is a concept store.`);
      setCart({});
    } catch (err) { setStatus(err instanceof Error ? `${err.message} Check the API is running, then try again.` : 'Order failed.'); }
    setPlacing(false);
  }

  return (
    <div>
      <p className="bg-forestdeep px-4 py-2 text-center text-sm text-white">Demo store — concept project. Orders are simulated, no payment is taken.</p>
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <span className="font-display text-2xl font-bold text-forest">Haven</span>
          <button onClick={() => setCartOpen(true)} className="rounded-md bg-forest px-4 py-2 font-medium text-white hover:bg-forestdeep" aria-label={`Open cart, ${count} items`}>
            Cart <span key={count} className="badge-pop inline-block rounded-full bg-white px-2 text-forest">{count}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4">
        <section className="relative -mx-4 overflow-hidden md:mx-0 md:mt-6 md:rounded-3xl">
          <Image src="/images/hero.jpg" priority alt="Warm living room with a sofa, cushions and pendant lights" width={1600} height={900} className="hero-img h-[520px] w-full object-cover md:h-[560px]" />
          <div className="absolute inset-0 bg-gradient-to-r from-forestdeep/90 via-forestdeep/60 to-transparent" />
          <div className="hero-copy absolute inset-0 flex w-full max-w-2xl flex-col justify-center px-6 text-white md:px-12">
            <p className="text-sm font-semibold uppercase tracking-widest text-amber-200">Haven · Demo store</p>
            <h1 className="mt-3 font-display text-4xl leading-tight md:text-6xl">Objects for a home that gets used every day.</h1>
            <p className="mt-4 max-w-prose text-lg text-white/90">Kitchen, lighting and furniture pieces chosen for daily use, not display shelves. Browse the collection and place a demo order in under a minute.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#shop" className="rounded-full bg-amber-400 px-6 py-3 font-semibold text-forestdeep transition hover:-translate-y-0.5 hover:bg-amber-300">Shop the collection</a>
              <a href="#featured" className="rounded-full border border-white/70 px-6 py-3 font-semibold text-white transition hover:bg-white/10">Featured pieces</a>
            </div>
            <p className="mt-5 text-sm text-white/80">{apiLive ? 'Live catalogue loaded from the Node.js API.' : 'Showing built-in catalogue (API offline fallback).'}</p>
          </div>
        </section>

        <section aria-label="Store promises" className="grid gap-3 py-8 text-center sm:grid-cols-3">
          {[['Free demo shipping','Simulated delivery on every order'],['30-day returns','Concept policy, shown like a real store'],['Secure checkout','Demo flow, no card ever asked']].map(([t,d]) => (
            <div key={t} className="rounded-2xl bg-mist px-4 py-5"><p className="font-display text-lg text-forestdeep">{t}</p><p className="mt-1 text-sm text-ink/70">{d}</p></div>
          ))}
        </section>

        <section id="featured" aria-labelledby="featured-heading" className="pb-14">
          <Reveal><h2 id="featured-heading" className="font-display text-3xl text-forestdeep">Featured collection</h2>
          <p className="mt-2 max-w-prose text-ink/75">Three pieces that carry a room: warm light, quiet ceramics, and a throw you will actually reach for.</p></Reveal>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {products.filter((p) => ['brass-table-lamp','ceramic-vase-duo','linen-throw-blanket'].includes(p.slug)).map((p, i) => (
              <Reveal key={p.slug} delay={i * 120}>
                <button onClick={() => setQuick(p)} className="group relative block w-full overflow-hidden rounded-3xl text-left" aria-label={`View ${p.name}`}>
                  <Image src={photo(p.slug)} alt={p.name} loading="lazy" width={800} height={600} className="h-80 w-full object-cover transition duration-700 group-hover:scale-105" />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-5 pt-16 text-white">
                    <span className="block font-display text-2xl">{p.name}</span>
                    <span className="mt-1 block text-sm text-white/85">{money(p.priceCents)} · View piece</span>
                  </span>
                </button>
              </Reveal>
            ))}
          </div>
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
                className="w-40 min-w-0 rounded-md border border-line px-3 py-2 sm:w-auto" />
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
                <li key={p.slug} className="card-lift flex flex-col overflow-hidden rounded-3xl border border-line bg-paper">
                  <button onClick={() => setQuick(p)} aria-label={`View ${p.name}`} className="group block aspect-[4/3] overflow-hidden bg-mist"><Image src={photo(p.slug)} alt={p.name} loading="lazy" width={800} height={600} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" /></button>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-sm font-medium text-brass">{p.category}</p>
                    <h3 className="mt-1 font-display text-lg leading-snug">{p.name}</h3>
                    <p className="mt-1 flex-1 text-sm text-ink/75">{p.blurb}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-lg font-semibold">{money(p.priceCents)}</span>
                      <button onClick={() => add(p.slug)} aria-live="polite" className={`rounded-full px-4 py-2 text-sm font-medium text-white transition ${added === p.slug ? 'bg-brass' : 'bg-forest hover:bg-forestdeep'}`}>{added === p.slug ? 'Added ✓' : 'Add to cart'}</button>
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
      <Reveal><section aria-labelledby="news-heading" className="mb-16 rounded-3xl bg-forest px-6 py-10 text-center text-white md:px-12">
          <h2 id="news-heading" className="font-display text-3xl">One thoughtful email a month</h2>
          <p className="mx-auto mt-2 max-w-prose text-white/85">New pieces, care tips for oak and linen, and nothing else. Demo form — no email is stored.</p>
          {subscribed ? <p role="status" className="mt-6 font-medium text-amber-200">Thanks — you are on the demo list.</p> : (
            <form className="mx-auto mt-6 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); setSubscribed(true); }}>
              <label className="sr-only" htmlFor="newsletter-email">Email address</label>
              <input id="newsletter-email" required type="email" placeholder="you@example.com" className="min-w-0 flex-1 rounded-full px-4 py-3 text-ink" />
              <button className="rounded-full bg-amber-400 px-5 py-3 font-semibold text-forestdeep transition hover:bg-amber-300">Subscribe</button>
            </form>)}
        </section></Reveal>
      </main>

      <footer className="border-t border-line py-8 text-center text-sm text-ink/70">
        Haven is a fictional brand. Demo store built with Next.js, Node.js and Postgres.
      </footer>

      {quick && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-ink/60 p-4" role="dialog" aria-modal="true" aria-label={quick.name}
          onClick={(e) => e.target === e.currentTarget && setQuick(null)}>
          <div className="modal-pop w-full max-w-lg overflow-hidden rounded-3xl bg-paper">
            <div className="aspect-[4/3] overflow-hidden"><Image src={photo(quick.slug)} alt={quick.name} width={800} height={600} className="h-full w-full object-cover" /></div>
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
        <div className="fixed inset-0 z-30 bg-ink/60" role="dialog" aria-modal="true" aria-label="Cart"
          onClick={(e) => e.target === e.currentTarget && setCartOpen(false)}>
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
                <form onSubmit={placeOrder} noValidate className="mt-6 space-y-3">
                  <h3 className="font-display text-xl">Demo checkout</h3>
                  <label className="block text-sm font-medium">Your name
                    <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-md border border-line px-3 py-2" autoComplete="name" /></label>
                  <label className="block text-sm font-medium">Email
                    <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-md border border-line px-3 py-2" autoComplete="email" /></label>
                  {formError && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{formError}</p>}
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
