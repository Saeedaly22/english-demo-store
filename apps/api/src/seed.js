const db = require('./db');
if (!process.env.DATABASE_URL) { console.log('DATABASE_URL not set: API will use in-memory seed data, nothing to seed.'); process.exit(0); }
db.init().then(async () => { console.log('Seeded products into Postgres.'); await db.pool.end(); })
  .catch((e) => { console.error(e); process.exit(1); });
