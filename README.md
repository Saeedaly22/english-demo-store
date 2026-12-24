# Hearth & Oak — Demo E-Commerce Store

A concept/demo store (fictional brand, simulated orders, no real payment) built to show a complete
storefront + API + database setup.

**Live demo:** https://english-demo-store.vercel.app
**API health:** https://english-demo-store-production.up.railway.app/health

## Stack
- `apps/web` — Next.js (App Router, TypeScript, Tailwind CSS), ready for Vercel
- `apps/api` — Node.js + Express API, ready for Railway
- Postgres for products and orders (via `pg`)

## Run locally
```bash
# API (in-memory seed data if DATABASE_URL is not set)
cd apps/api && npm install && npm run dev        # http://localhost:4000/health

# Optional: real Postgres
docker compose up -d db
DATABASE_URL=postgres://demo:demo@localhost:5432/demo_store npm --prefix apps/api run seed

# Web
cd apps/web && npm install && npm run dev        # http://localhost:3000
```
Copy `apps/web/.env.example` to `.env.local` and `apps/api/.env.example` to `.env` as needed.
No secrets are committed.

## API
- `GET /health` — status and which data mode is active
- `GET /products`, `GET /products/:slug`
- `POST /orders` — validates name/email/items, prices the order server-side, stores it

If `DATABASE_URL` is absent the API serves the same 8 seeded products from memory and keeps
orders in memory, so the demo runs anywhere. Set `DATABASE_URL` for persistent Postgres storage;
tables are created and products seeded automatically on startup.

The web app fetches `NEXT_PUBLIC_API_URL` and falls back to a built-in catalogue if the API is down.

## Deploy (not done yet)
1. Push this repo to GitHub.
2. Vercel: import the repo, root directory `apps/web`, set `NEXT_PUBLIC_API_URL` to the Railway API URL.
3. Railway: deploy `apps/api`, add a Postgres database, set `DATABASE_URL` from the database service
   and `CORS_ORIGIN` to the Vercel site URL.

## Tests
```bash
cd apps/api && npm test          # API validation, pricing and CORS tests
cd apps/web && npm run typecheck && npm run build
```
