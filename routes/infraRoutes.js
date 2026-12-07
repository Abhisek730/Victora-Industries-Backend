import { Router } from 'express';
import * as infra from '../controllers/infraController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Public - used by the website later
router.get('/', infra.getPublic);

// Admin - section heading
router.get('/section', protect, infra.getSection);
router.put('/section', protect, infra.updateSection);

// Admin - cards (JSON bodies - image is uploaded to Cloudinary by the frontend first)
router.get('/icons', protect, infra.listIcons);
router.get('/cards', protect, infra.listCards);
router.put('/cards/reorder', protect, infra.reorderCards);
router.post('/cards', protect, infra.createCard);
router.put('/cards/:id', protect, infra.updateCard);
router.patch('/cards/:id/toggle', protect, infra.toggleCard);
router.delete('/cards/:id', protect, infra.removeCard);

export default router;
