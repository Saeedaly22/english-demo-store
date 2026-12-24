import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'Hearth & Oak — Home Goods (Demo Store)',
  description: 'Demo e-commerce store built with Next.js, Node.js and Postgres. Concept project, no real orders.',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
