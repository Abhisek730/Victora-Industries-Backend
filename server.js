import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import helmet from 'helmet';
import mongoose from 'mongoose';

import connectDB from './config/db.js';
import './config/cloudinary.js';
import authRoutes from './routes/authRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import heroRoutes from './routes/heroRoutes.js';
import infraRoutes from './routes/infraRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import bannerRoutes from './routes/bannerRoutes.js';
import { notFound, errorHandler } from './middleware/error.js';

// Fail fast if required config is missing (instead of crashing on the first login)
const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET'];
const missingEnv = REQUIRED_ENV.filter((k) => !process.env[k]);
if (missingEnv.length) {
  console.error(`Missing required env vars: ${missingEnv.join(', ')}`);
  process.exit(1);
}
if (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters in production');
  process.exit(1);
}

const app = express();

// Behind a proxy (Render, Railway, Nginx...) so req.ip is the real client IP for rate limiting.
// Set TRUST_PROXY to the number of proxies in front of the app (default 1).
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

// Routes the public website reads – open to any origin
const PUBLIC_GET = ['/api/hero', '/api/infrastructure', '/api/banners'];
const isPublicPath = (p) => {
  const path = p.replace(/\/$/, '');
  if (PUBLIC_GET.includes(path)) return true;
  // /api/banners/<page> is public, /api/banners/all is admin-only
  return /^\/api\/banners\/[a-z0-9-]+$/.test(path) && path !== '/api/banners/all';
};

app.use(
  cors((req, cb) => {
    const origin = req.header('Origin');
    const isPublic = req.method === 'GET' && isPublicPath(req.path);
    // allow tools like Postman (no origin), the public routes, and the configured admin URLs
    if (!origin || isPublic || allowedOrigins.includes(origin)) return cb(null, { origin: true });
    cb(null, { origin: false });
  })
);
app.use(express.json({ limit: '1mb' }));
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

app.get('/api/health', (_req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({ status: dbUp ? 'ok' : 'degraded', db: dbUp ? 'up' : 'down' });
});
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/hero', heroRoutes);
app.use('/api/infrastructure', infraRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

let server;

connectDB()
  .then(() => {
    server = app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });

async function shutdown(signal) {
  console.log(`${signal} received, shutting down…`);
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  try {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error during shutdown:', err);
    process.exit(1);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  process.exit(1);
});
