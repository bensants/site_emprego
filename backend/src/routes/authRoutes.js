import express from 'express';
import { register, login, getMe, updateMe, deleteMe } from '../controllers/authController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, getMe);
router.put('/me', requireAuth, updateMe);
router.delete('/me', requireAuth, deleteMe);

export default router;
