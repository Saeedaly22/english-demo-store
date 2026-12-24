import Link from 'next/link';
export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="font-display text-6xl text-forest">Haven</p>
      <h1 className="mt-6 font-display text-3xl text-forestdeep">This page is not on the shelf.</h1>
      <p className="mt-3 text-ink/75">The link may be old, or the page moved. Head back to the shop to keep browsing.</p>
      <Link href="/" className="mt-8 inline-block rounded-full bg-forest px-6 py-3 font-semibold text-white hover:bg-forestdeep">Back to the shop</Link>
    </main>
  );
}
