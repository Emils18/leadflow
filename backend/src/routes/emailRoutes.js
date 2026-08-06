import express from 'express';
import {
  sendEmailController,
  getEmailLogsController,
  getEmailQuotaController,
  getSmtpSettingsController,
  updateSmtpSettingsController,
  testSmtpConnectionController,
  getTemplatesController,
  createTemplateController,
  updateTemplateController,
  deleteTemplateController,
} from '../controllers/emailController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/send', requireAuth, sendEmailController);
router.get('/logs', requireAuth, getEmailLogsController);
router.get('/quota', requireAuth, getEmailQuotaController);
router.get('/settings', requireAuth, getSmtpSettingsController);
router.post('/settings', requireAuth, updateSmtpSettingsController);
router.post('/test-connection', requireAuth, testSmtpConnectionController);

// Email Template Endpoints
router.get('/templates', requireAuth, getTemplatesController);
router.post('/templates', requireAuth, createTemplateController);
router.patch('/templates/:id', requireAuth, updateTemplateController);
router.delete('/templates/:id', requireAuth, deleteTemplateController);

export default router;