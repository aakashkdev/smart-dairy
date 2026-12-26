import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Farmer } from '../models/Farmer.js';
import { RateChart } from '../models/RateChart.js';
import { buildSudhaReferenceSlabs } from '../utils/rateUtils.js';

/**
 * Ensures baseline Admin(s), Demo Farmer (when DEMO_MODE=true), and baseline RateChart
 * exist on a fresh database. Never overwrites existing accounts or rate charts.
 */
export async function ensureDefaultAdmin() {
  // Ensure farmerCode index uses partialFilterExpression (fixes legacy sparse index on null)
  await User.syncIndexes().catch(async () => {
    await User.collection.dropIndex('farmerCode_1').catch(() => {});
    await User.syncIndexes().catch(() => {});
  });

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

  // Ensure recruiter demo admin exists: demo@smartdairy.com / Demo@1234
  const demoAdminUsername = 'DEMO@SMARTDAIRY.COM';
  const existingDemoAdmin = await User.findOne({ username: demoAdminUsername, role: 'admin' });
  if (!existingDemoAdmin) {
    const demoHash = await bcrypt.hash('Demo@1234', 10);
    await User.create({
      username: demoAdminUsername,
      role: 'admin',
      name: 'Demo Admin (Smart Dairy)',
      passwordHash: demoHash,
      mustChangePin: false,
      isActive: true,
    });
  }

  // Ensure demo farmer (9999999991 / 123456) exists when DEMO_MODE=true
  if (process.env.DEMO_MODE === 'true') {
    let demoFarmer = await Farmer.findOne({ farmerCode: 'FDEMO' });
    if (!demoFarmer) {
      demoFarmer = await Farmer.create({
        farmerCode: 'FDEMO',
        name: 'Ramesh Kumar (Demo)',
        mobile: '9999999991',
        mobileVerifiedByAdmin: true,
        village: 'Lohra',
        isActive: true,
        openingBalance: 0,
        joinedOn: '2026-01-01',
      });
    }
    const demoFarmerUser = await User.findOne({ farmerId: demoFarmer._id, role: 'farmer' });
    if (!demoFarmerUser) {
      const pinHash = await bcrypt.hash('123456', 10);
      await User.create({
        username: demoFarmer.farmerCode,
        role: 'farmer',
        name: demoFarmer.name,
        farmerId: demoFarmer._id,
        farmerCode: demoFarmer.farmerCode,
        passwordHash: pinHash,
        mustChangePin: false,
        isActive: true,
      });
    }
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
