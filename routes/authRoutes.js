import { Router } from 'express';
import { login, me, changePassword } from '../controllers/authController.js';
import { rateLimit } from 'express-rate-limit';
import { protect } from '../middleware/auth.js';

const router = Router();

// Brute-force protection: 10 failed logins per IP per 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many login attempts, please try again in 15 minutes' },
});

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts, please try again later' },
});

router.post('/login', loginLimiter, login);
router.get('/me', protect, me);
router.put('/change-password', passwordLimiter, protect, changePassword);

export default router;
