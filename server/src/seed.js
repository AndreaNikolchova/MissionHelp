import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';

/**
 * Създава първоначален админ профил + няколко примерни потребителя.
 * ВНИМАНИЕ: при in-memory Mongo (без MONGO_URI) данните НЕ се пазят след спиране.
 * За да има постоянен админ, задай MONGO_URI в .env (напр. MongoDB Atlas).
 */
async function seed() {
  await connectDB();

  const email = (process.env.ADMIN_EMAIL || 'admin@pomagay.bg').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const name = process.env.ADMIN_NAME || 'Администратор';

  let admin = await User.findOne({ email });
  if (admin) {
    console.log(`ℹ️  Админ вече съществува: ${email}`);
  } else {
    admin = new User({ name, email, role: 'admin', verificationLevel: 'verified', verificationStatus: 'approved' });
    await admin.setPassword(password);
    await admin.save();
    console.log(`✅ Създаден админ: ${email} / ${password}`);
  }

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
