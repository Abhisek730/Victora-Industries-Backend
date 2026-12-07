import { Router } from 'express';
import * as banner from '../controllers/bannerController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Admin ('/all' must come before '/:page')
router.get('/all', protect, banner.listAdmin);
router.put('/:page', protect, banner.update);
router.delete('/:page', protect, banner.remove);

// Public - used by the website
router.get('/', banner.listPublic);
router.get('/:page', banner.getPublic);

export default router;
