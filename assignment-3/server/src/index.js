import 'dotenv/config';
import { connectDb } from './config/db.js';
import { seedDatabase } from './seed.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  await connectDb();
  const seedResult = await seedDatabase({ reset: false });
  if (seedResult.seeded) {
    console.log('[Seed] Initialized demo users, campaigns, and registrations.');
  }

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[Server] BloodLink MERN API listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Startup failed:', err);
  process.exit(1);
});
