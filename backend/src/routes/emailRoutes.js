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
  saveDraftController,
  trackOpenController,
} from '../controllers/emailController.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';

const router = express.Router();

// Public Open Tracking Pixel Endpoint (No Auth required for email clients)
router.get('/track/open/:log_id', trackOpenController);

// Protected Email Endpoints
router.post('/send', requireAuth, requirePermission('can_send_email'), sendEmailController);
router.post('/draft', requireAuth, saveDraftController);
router.get('/logs', requireAuth, getEmailLogsController);
router.get('/quota', requireAuth, getEmailQuotaController);
router.get('/settings', requireAuth, requirePermission('can_manage_settings'), getSmtpSettingsController);
router.post('/settings', requireAuth, requirePermission('can_manage_settings'), updateSmtpSettingsController);
router.post('/test-connection', requireAuth, requirePermission('can_manage_settings'), testSmtpConnectionController);

// Email Template Endpoints
router.get('/templates', requireAuth, getTemplatesController);
router.post('/templates', requireAuth, createTemplateController);
router.patch('/templates/:id', requireAuth, updateTemplateController);
router.delete('/templates/:id', requireAuth, deleteTemplateController);

export default router;