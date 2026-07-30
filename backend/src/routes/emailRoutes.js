import express from 'express';
import {
  sendEmailController,
  getEmailLogsController,
  getSmtpSettingsController,
  updateSmtpSettingsController,
  testSmtpConnectionController,
} from '../controllers/emailController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/send', requireAuth, sendEmailController);
router.get('/logs', requireAuth, getEmailLogsController);
router.get('/settings', requireAuth, getSmtpSettingsController);
router.post('/settings', requireAuth, updateSmtpSettingsController);
router.post('/test-connection', requireAuth, testSmtpConnectionController);

export default router;