export type Product = { slug: string; name: string; category: string; priceCents: number; blurb: string; hue: number; shape: string };
export const fallbackProducts: Product[] = [
  { slug: 'oak-serving-board', name: 'Oak Serving Board', category: 'Kitchen', priceCents: 4800, blurb: 'Solid oak board with a juice groove and leather hanging loop.', hue: 32, shape: 'board' },
  { slug: 'stoneware-mug-set', name: 'Stoneware Mug Set of 4', category: 'Kitchen', priceCents: 3600, blurb: 'Hand-glazed stoneware mugs that keep coffee warm longer.', hue: 150, shape: 'mug' },
  { slug: 'linen-throw-blanket', name: 'Linen Throw Blanket', category: 'Living', priceCents: 7200, blurb: 'Breathable washed linen throw for sofas and reading chairs.', hue: 96, shape: 'throw' },
  { slug: 'brass-table-lamp', name: 'Brass Table Lamp', category: 'Lighting', priceCents: 11800, blurb: 'Brushed brass lamp with a warm dimmable LED bulb included.', hue: 42, shape: 'lamp' },
  { slug: 'ceramic-vase-duo', name: 'Ceramic Vase Duo', category: 'Decor', priceCents: 5400, blurb: 'Two matte ceramic vases in complementary heights.', hue: 190, shape: 'vase' },
  { slug: 'walnut-side-table', name: 'Walnut Side Table', category: 'Furniture', priceCents: 18900, blurb: 'Compact walnut side table with a lower magazine shelf.', hue: 24, shape: 'table' },
  { slug: 'cotton-duvet-set', name: 'Cotton Duvet Set', category: 'Bedroom', priceCents: 9400, blurb: 'Crisp cotton percale duvet cover with two pillowcases.', hue: 210, shape: 'duvet' },
  { slug: 'herb-window-planter', name: 'Herb Window Planter', category: 'Garden', priceCents: 2900, blurb: 'Self-watering planter sized for kitchen windowsills.', hue: 120, shape: 'planter' },
];
export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
