import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';

import connectDB from './config/db.js';
import './config/cloudinary.js';
import authRoutes from './routes/authRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import heroRoutes from './routes/heroRoutes.js';
import infraRoutes from './routes/infraRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import bannerRoutes from './routes/bannerRoutes.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();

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

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/hero', heroRoutes);
app.use('/api/infrastructure', infraRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
