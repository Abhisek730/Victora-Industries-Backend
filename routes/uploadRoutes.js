import { Router } from 'express';
import { destroy, getSignature } from '../controllers/uploadController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.post('/signature', protect, getSignature);
router.post('/destroy', protect, destroy);

export default router;
