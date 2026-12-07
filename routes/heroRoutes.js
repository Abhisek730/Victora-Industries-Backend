import { Router } from 'express';
import * as hero from '../controllers/heroController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Public - used by the website later
router.get('/', hero.listPublic);

// Admin (JSON bodies - files are uploaded to Cloudinary by the frontend first)
router.get('/all', protect, hero.listAll);
router.put('/reorder', protect, hero.reorder);
router.post('/', protect, hero.create);
router.get('/:id', protect, hero.getOne);
router.put('/:id', protect, hero.update);
router.patch('/:id/toggle', protect, hero.toggle);
router.delete('/:id', protect, hero.remove);

export default router;
