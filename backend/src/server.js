import { connectDB, isReplicaSetSupported } from './config/db.js';
import { ensureDefaultAdmin } from './config/bootstrap.js';
import { env } from './config/env.js';
import { createApp } from './app.js';

async function start() {
  await connectDB();
  await ensureDefaultAdmin();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(
      `Smart Dairy API running on http://localhost:${env.port} (MongoDB ReplicaSet: ${
        isReplicaSetSupported() ? 'enabled' : 'standalone fallback'
      })`
    );
  });
}

start().catch((err) => {
  console.error('Failed to start Smart Dairy server:', err);
  process.exit(1);
});
