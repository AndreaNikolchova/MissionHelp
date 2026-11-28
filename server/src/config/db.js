import mongoose from 'mongoose';

/**
 * Вдига вграден in-memory MongoDB (без инсталация, само за разработка/демо).
 * ВНИМАНИЕ: данните се губят при спиране на процеса.
 */
async function startInMemory() {
  console.log('🧠 Вдигам вграден in-memory MongoDB (без инсталация)...');
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const mem = await MongoMemoryServer.create();
  // Пазим референция, за да не бъде спрян от garbage collector
  globalThis.__MONGO_MEM__ = mem;
  await mongoose.connect(mem.getUri());
  console.log('✅ In-memory MongoDB е готов. ВНИМАНИЕ: данните се губят при рестарт!');
}

/**
 * Свързва се към MongoDB.
 * 1. Ако MONGO_URI е зададен -> пробва да се свърже с него (напр. Atlas или локален Mongo).
 * 2. Ако MONGO_URI липсва ИЛИ връзката се провали -> автоматично вдига вграден
 *    in-memory MongoDB. Така проектът тръгва на всеки компютър само с Node.js,
 *    без да е нужно да инсталираш или стартираш MongoDB.
 */
export async function connectDB() {
  const uri = process.env.MONGO_URI?.trim();
  mongoose.set('strictQuery', true);

  if (!uri) {
    console.log('⚠️  MONGO_URI не е зададен — ползвам вграден in-memory MongoDB.');
    await startInMemory();
    return;
  }

  try {
    // Кратък таймаут, за да не "виси" ако MongoDB не работи (напр. localhost:27017).
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    const safeUri = uri.replace(/\/\/[^@]*@/, '//***:***@'); // скриваме креденшъли в лога
    console.log(`✅ Свързан с MongoDB: ${safeUri}`);
  } catch (err) {
    console.warn(`⚠️  Неуспешна връзка с MONGO_URI (${err.message}).`);
    console.warn('↩️  Връщам се към вграден in-memory MongoDB, за да тръгне приложението.');
    await startInMemory();
  }
}
