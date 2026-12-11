import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';

/**
 * Ensures at least one Admin account exists on a fresh database (e.g. Render + MongoDB Atlas).
 * Never overwrites existing admin accounts.
 */
export async function ensureDefaultAdmin() {
  const adminCount = await User.countDocuments({ role: 'admin' });
  if (adminCount > 0) return;

  const username = String(process.env.DEFAULT_ADMIN_USERNAME || 'ADMIN').trim().toUpperCase();
  const password = String(process.env.DEFAULT_ADMIN_PASSWORD || 'admin123');
  const passwordHash = await bcrypt.hash(password, 10);

  await User.create({
    username,
    role: 'admin',
    name: 'Dairy Owner (Admin)',
    passwordHash,
    mustChangePin: false,
    isActive: true,
  });

  console.log(`Default Admin initialized -> Username: ${username}`);
}
