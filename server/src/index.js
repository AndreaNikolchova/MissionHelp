import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';

import { connectDB } from './config/db.js';
import { ensureAdmin } from './bootstrap.js';
import { UPLOADS_DIR } from './utils/images.js';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import eventRoutes from './routes/events.js';
import verificationRoutes from './routes/verification.js';
import adminRoutes from './routes/admin.js';

const app = express();

const corsOrigin = process.env.CORS_ORIGIN || '*';
app.use(cors({ origin: corsOrigin === '*' ? true : corsOrigin.split(',') }));
app.use(express.json({ limit: '15mb' })); // по-голям лимит заради base64 снимките
app.use(morgan('dev'));

// Сервиране на качените снимки
app.use('/uploads', express.static(UPLOADS_DIR));

// Health check
app.get('/api/health', (req, res) => res.json({ ok: true, service: 'pomagay-api' }));

// Маршрути
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/admin', adminRoutes);

// 404
app.use((req, res) => res.status(404).json({ error: 'Маршрутът не е намерен' }));

const PORT = process.env.PORT || 4000;

connectDB()
  .then(async () => {
    await ensureAdmin();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 API слуша на http://localhost:${PORT} (и в LAN)`);
      console.log(`   Health: http://localhost:${PORT}/api/health`);
    });
  })
  .catch((err) => {
    console.error('❌ Неуспешно свързване с базата:', err);
    process.exit(1);
  });
