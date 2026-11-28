import { User } from './models/User.js';

/**
 * Гарантира, че има поне един админ профил.
 * Полезно при in-memory Mongo (данните се губят при рестарт),
 * за да има винаги с какво да влезеш в админ панела.
 */
export async function ensureAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@pomagay.bg').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const name = process.env.ADMIN_NAME || 'Администратор';

  const existing = await User.findOne({ email });
  if (existing) return;

  const admin = new User({
    name,
    email,
    role: 'admin',
    verificationLevel: 'verified',
    verificationStatus: 'approved',
  });
  await admin.setPassword(password);
  await admin.save();
  console.log(`👤 Създаден админ по подразбиране: ${email} / ${password}`);
}
