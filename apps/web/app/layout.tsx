import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  metadataBase: new URL('https://english-demo-store.vercel.app'),
  title: 'Haven — Home Goods (Demo Store)',
  description: 'Haven is a demo e-commerce store built with Next.js, Node.js and Postgres. Concept project, no real orders.',
  openGraph: {
    title: 'Haven — Home Goods (Demo Store)',
    description: 'A complete demo storefront with catalogue, cart and checkout, backed by a Node.js API and Postgres.',
    url: '/',
    siteName: 'Haven',
    type: 'website',
    images: [{ url: '/images/hero.jpg', width: 1600, height: 900, alt: 'Haven demo store — warm living room' }],
  },
  twitter: { card: 'summary_large_image', title: 'Haven — Home Goods (Demo Store)', images: ['/images/hero.jpg'] },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
