import express from 'express';
import { sendEmailController, getEmailLogsController } from '../controllers/emailController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/send', requireAuth, sendEmailController);
router.get('/logs', requireAuth, getEmailLogsController);

export default router;