'use client';
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="font-display text-6xl text-forest">Haven</p>
      <h1 className="mt-6 font-display text-3xl text-forestdeep">Something tipped over.</h1>
      <p className="mt-3 text-ink/75">The demo store hit an unexpected error. Try again — your cart is saved in this browser.</p>
      <button onClick={reset} className="mt-8 rounded-full bg-forest px-6 py-3 font-semibold text-white hover:bg-forestdeep">Try again</button>
    </main>
  );
}
