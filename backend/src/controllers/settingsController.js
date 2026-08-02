import prisma from '../utils/db.js';

const DEFAULT_COMPANY_SETTINGS = {
  companyName: 'Cube Tech Innovations',
  adminEmail: '',
  timezone: 'UTC-5 (Eastern Time)',
};

const formatCompanySettings = (setting) => ({
  companyName: setting.company_name,
  adminEmail: setting.admin_email,
  timezone: setting.timezone,
});

/**
 * GET /api/settings/company
 */
export const getCompanySettings = async (req, res) => {
  try {
    const setting = await prisma.companySetting.findFirst({
      orderBy: { id: 'desc' },
    });

    if (!setting) {
      return res.status(200).json({
        ...DEFAULT_COMPANY_SETTINGS,
        adminEmail: req.user?.email || DEFAULT_COMPANY_SETTINGS.adminEmail,
      });
    }

    return res.status(200).json(formatCompanySettings(setting));
  } catch (error) {
    console.error('Fetch company settings error:', error);
    return res.status(500).json({ error: 'Failed to load company settings.' });
  }
};

/**
 * POST /api/settings/company
 */
export const updateCompanySettings = async (req, res) => {
  try {
    const companyName = String(req.body.companyName || '').trim();
    const adminEmail = String(req.body.adminEmail || '').trim().toLowerCase();
    const timezone = String(req.body.timezone || '').trim();

    if (!companyName || !adminEmail || !timezone) {
      return res.status(400).json({
        error: 'Company name, admin email, and timezone are required.',
      });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(adminEmail)) {
      return res.status(400).json({ error: 'Please enter a valid admin email.' });
    }

    const existing = await prisma.companySetting.findFirst({
      orderBy: { id: 'desc' },
    });

    const data = {
      company_name: companyName,
      admin_email: adminEmail,
      timezone,
    };

    const updated = existing
      ? await prisma.companySetting.update({
          where: { id: existing.id },
          data,
        })
      : await prisma.companySetting.create({ data });

    return res.status(200).json({
      message: 'Account settings saved successfully.',
      settings: formatCompanySettings(updated),
    });
  } catch (error) {
    console.error('Save company settings error:', error);
    return res.status(500).json({ error: 'Failed to save company settings.' });
  }
};
