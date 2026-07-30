import { Router } from 'express';
import {
  login,
  getSession,
  forgotPassword,
  resetPasswordWithToken,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/login', login);
router.get('/session', requireAuth, getSession);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPasswordWithToken);

export default router;