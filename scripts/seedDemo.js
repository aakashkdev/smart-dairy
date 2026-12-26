import mongoose from 'mongoose';
import { runSeed } from '../backend/src/seed/seedData.js';
import { ensureDefaultAdmin } from '../backend/src/config/bootstrap.js';

async function main() {
  process.env.DEMO_MODE = 'true';
  await runSeed({ forceReset: true });
  await ensureDefaultAdmin();
  console.log('Demo seed complete:');
  console.log('  Demo Admin: demo@smartdairy.com / Demo@1234');
  console.log('  Demo Farmer: 9999999991 (FDEMO) / 123456');
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Demo seed failed:', err);
  process.exit(1);
});
