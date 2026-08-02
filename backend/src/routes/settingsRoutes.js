import express from 'express';
import {
  getCompanySettings,
  updateCompanySettings,
} from '../controllers/settingsController.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';

const router = express.Router();

router.get(
  '/company',
  requireAuth,
  requirePermission('can_manage_settings'),
  getCompanySettings
);

router.post(
  '/company',
  requireAuth,
  requirePermission('can_manage_settings'),
  updateCompanySettings
);

export default router;
