import type { Config } from 'tailwindcss';
export default {
  content: ['./app/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: { extend: { colors: {
    ink: '#17201b', forest: '#1d3b2a', forestdeep: '#122619', brass: '#8a6414',
    sage: '#e7ede4', paper: '#ffffff', mist: '#f4f6f3', line: '#d8ded6',
  }, fontFamily: { display: ['Georgia', 'serif'], body: ['system-ui', 'sans-serif'] } } },
  plugins: [],
} satisfies Config;
