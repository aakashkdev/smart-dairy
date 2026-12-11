import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { RateChart } from '../models/RateChart.js';
import { buildSudhaReferenceSlabs } from '../utils/rateUtils.js';

/**
 * Ensures at least one Admin account and one baseline RateChart exist on a fresh database
 * (e.g. Render + MongoDB Atlas). Never overwrites existing accounts or rate charts.
 */
export async function ensureDefaultAdmin() {
  const adminCount = await User.countDocuments({ role: 'admin' });
  let adminUser = null;

  if (adminCount === 0) {
    const username = String(process.env.DEFAULT_ADMIN_USERNAME || 'ADMIN').trim().toUpperCase();
    const password = String(process.env.DEFAULT_ADMIN_PASSWORD || 'admin123');
    const passwordHash = await bcrypt.hash(password, 10);

    adminUser = await User.create({
      username,
      role: 'admin',
      name: 'Dairy Owner (Admin)',
      passwordHash,
      mustChangePin: false,
      isActive: true,
    });
    console.log(`Default Admin initialized -> Username: ${username}`);
  }

  const chartCount = await RateChart.countDocuments();
  if (chartCount === 0) {
    await RateChart.create({
      name: 'Sudha / COMFED Bihar Reference Chart (2026)',
      effectiveFrom: '2026-01-01',
      slabs: buildSudhaReferenceSlabs(),
      notes:
        'COMFED two-axis reference (3.5/8.5 => Rs 35.50, 6.0/9.0 => Rs 52.00). Verify with your local Sudha union circular.',
      createdBy: adminUser?._id || null,
    });
    console.log('Default Sudha / COMFED reference rate chart initialized.');
  }
}
