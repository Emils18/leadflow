import prisma from '../utils/db.js';
import { sendMail, testSmtpConnection } from '../utils/mailer.js';
import { isAdminUser } from '../middleware/auth.js';
import { encryptSecret } from '../utils/crypto.js';

let DAILY_EMAIL_LIMIT = 500;
let EMAIL_WARNING_THRESHOLD = 450;
let getTodayEmailCount = async () => 0;

try {
  const quotaModule = await import('../utils/emailQuota.js');
  if (quotaModule) {
    DAILY_EMAIL_LIMIT = quotaModule.DAILY_EMAIL_LIMIT || 500;
    EMAIL_WARNING_THRESHOLD = quotaModule.EMAIL_WARNING_THRESHOLD || 450;
    getTodayEmailCount = quotaModule.getTodayEmailCount || (async () => 0);
  }
} catch (e) {}

const replaceLeadVariables = (text, lead) => {
  if (!text) return '';
  const replacements = {
    first_name: lead?.first_name || lead?.company_name || 'Valued Contact',
    last_name: lead?.last_name || '',
    company: lead?.company_name || 'Cube Tech Innovations',
    company_name: lead?.company_name || 'Cube Tech Innovations',
    email: lead?.email || '',
    job_title: lead?.job_title || '',
  };

  return text.replace(/\{\{\s*(first_name|last_name|company|company_name|email|job_title)\s*\}\}/gi, (_, key) => {
    const lowerKey = key.toLowerCase();
    return replacements[lowerKey] !== undefined ? replacements[lowerKey] : '';
  });
};

// 1x1 Transparent GIF Pixel Buffer
const TRANSPARENT_GIF_PIXEL = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64'
);

// Public Open Tracking Pixel Controller (Item 13.1)
export const trackOpenController = async (req, res) => {
  try {
    const logId = Number(req.params.log_id);

    if (logId && !isNaN(logId)) {
      const emailLog = await prisma.emailLog.findUnique({
        where: { id: logId },
      });

      if (emailLog && !emailLog.opened_at) {
        await prisma.emailLog.update({
          where: { id: logId },
          data: {
            opened_at: new Date(),
            status: 'opened',
          },
        });

        await prisma.leadActivity.create({
          data: {
            lead_id: emailLog.lead_id,
            user_id: emailLog.sender_user_id,
            activity_type: 'email_opened',
            description: `Recipient opened email: "${emailLog.subject}"`,
          },
        });
      }
    }
  } catch (error) {
    console.error('Track email open error:', error);
  }

  // Return transparent GIF pixel immediately
  res.writeHead(200, {
    'Content-Type': 'image/gif',
    'Content-Length': TRANSPARENT_GIF_PIXEL.length,
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  });
  return res.end(TRANSPARENT_GIF_PIXEL);
};

export const sendEmailController = async (req, res) => {
  try {
    const { to, subject, body, lead_id, template_id, fromEmail, fromName } = req.body;
    const currentUserId = req.user?.id || 1;

    if (!to || !subject || !body) {
      return res.status(400).json({ error: 'Recipient email, subject, and message body are required.' });
    }

    const recipientEmails = String(to)
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean);

    if (recipientEmails.length === 0) {
      return res.status(400).json({ error: 'No valid recipient email address provided.' });
    }

    const sentToday = await getTodayEmailCount();

    if (sentToday >= DAILY_EMAIL_LIMIT) {
      return res.status(429).json({
        error: `Daily email limit of ${DAILY_EMAIL_LIMIT} has been reached. Sending will resume tomorrow.`,
      });
    }

    if (sentToday + recipientEmails.length > DAILY_EMAIL_LIMIT) {
      const remainingQuota = Math.max(DAILY_EMAIL_LIMIT - sentToday, 0);
      return res.status(429).json({
        error: `Sending ${recipientEmails.length} recipient email(s) exceeds your remaining daily quota of ${remainingQuota} (Limit: ${DAILY_EMAIL_LIMIT}).`,
      });
    }

    let validTemplateId = null;
    if (template_id && !isNaN(Number(template_id))) {
      try {
        const dbTemplate = await prisma.emailTemplate.findUnique({
          where: { id: Number(template_id) },
        });
        if (dbTemplate) validTemplateId = dbTemplate.id;
      } catch (e) {}
    }

    let activeSenderEmail = fromEmail || process.env.CUBETECH_SMTP_FROM || 'admin@sales-cubetech.cloud';
    let activeSenderName = fromName || process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations';

    const emailedStatus = await prisma.leadStatus.findFirst({
      where: { status_name: { equals: 'Emailed' } },
    });

    const createdLogs = [];
    const skippedDncEmails = [];
    const baseUrl = process.env.APP_BASE_URL || `${req.protocol}://${req.get('host')}`;

    for (const email of recipientEmails) {
      let targetLead = null;

      try {
        if (lead_id) {
          targetLead = await prisma.lead.findUnique({
            where: { id: Number(lead_id) },
            include: { status: true },
          });
        }

        if (!targetLead) {
          targetLead = await prisma.lead.findUnique({
            where: { email },
            include: { status: true },
          });
        }

        if (targetLead && (targetLead.do_not_contact || targetLead.unsubscribed_at)) {
          skippedDncEmails.push(email);
          continue;
        }

        if (!targetLead) {
          let source = await prisma.leadSource.findFirst();
          if (!source) {
            source = await prisma.leadSource.create({
              data: { source_name: 'Outreach Campaign', description: 'Created via campaign send' },
            });
          }

          let status = emailedStatus || (await prisma.leadStatus.findFirst());
          if (!status) {
            status = await prisma.leadStatus.create({
              data: { status_name: 'Emailed', display_order: 2, color_hex: '#8b5cf6' },
            });
          }

          targetLead = await prisma.lead.create({
            data: {
              company_name: email.split('@')[0],
              email: email,
              country: 'Philippines',
              source_id: source.id,
              status_id: status.id,
              assigned_user_id: currentUserId,
              created_by: currentUserId,
            },
            include: { status: true },
          });
        }
      } catch (leadErr) {
        console.error('Lead lookup warning:', leadErr);
      }

      const personalizedSubject = replaceLeadVariables(subject, targetLead);
      const personalizedBody = replaceLeadVariables(body, targetLead);

      const htmlBody = personalizedBody.includes('<p>') || personalizedBody.includes('<br>') || personalizedBody.includes('<img')
        ? personalizedBody
        : personalizedBody.replace(/\n/g, '<br>');

      const plainTextBody = personalizedBody.replace(/<[^>]*>/g, '');

      if (targetLead) {
        const safeLoggedHtml = htmlBody.length > 60000
          ? htmlBody.replace(/src="data:image\/[^;]+;base64,[^"]+"/g, 'src="[Uploaded Image File]"')
          : htmlBody;

        try {
          const log = await prisma.emailLog.create({
            data: {
              lead_id: targetLead.id,
              sender_user_id: currentUserId,
              template_id: validTemplateId,
              recipient_email: email,
              subject: personalizedSubject,
              body_html: safeLoggedHtml,
              status: 'sent',
              sent_at: new Date(),
            },
            include: { lead: true, sender: true },
          });

          createdLogs.push(log);

          // Append open tracking pixel to final outbound HTML email
          const trackedHtmlBody = `${htmlBody}<img src="${baseUrl}/api/emails/track/open/${log.id}" width="1" height="1" alt="" style="display:none !important;" />`;

          try {
            await sendMail({
              to: email,
              subject: personalizedSubject,
              text: plainTextBody,
              html: trackedHtmlBody,
              fromName: activeSenderName,
              fromEmail: activeSenderEmail,
            });
          } catch (mailErr) {
            console.error('Nodemailer SMTP Transmit Error:', mailErr);
            return res.status(400).json({ error: `SMTP Dispatch Failed: ${mailErr.message || 'Please check SMTP settings.'}` });
          }

          const currentStatusName = targetLead.status?.status_name?.toLowerCase() || '';
          const shouldAutoAdvance = ['new', 'not emailed'].includes(currentStatusName);

          await prisma.lead.update({
            where: { id: targetLead.id },
            data: {
              last_contacted_at: new Date(),
              ...(shouldAutoAdvance && emailedStatus ? { status_id: emailedStatus.id } : {}),
            },
          });

          await prisma.leadActivity.create({
            data: {
              lead_id: targetLead.id,
              user_id: currentUserId,
              activity_type: 'email_sent',
              description: shouldAutoAdvance && emailedStatus
                ? `Sent email: "${personalizedSubject}" (Pipeline status auto-set to Emailed)`
                : `Sent email: "${personalizedSubject}"`,
            },
          });
        } catch (dbErr) {
          console.error('DB log creation warning:', dbErr);
        }
      }
    }

    return res.status(200).json({
      message: skippedDncEmails.length > 0
        ? `Email sent successfully via SMTP. (${skippedDncEmails.length} recipient(s) skipped due to Do-Not-Contact preference)`
        : 'Email sent successfully via SMTP.',
      logs: createdLogs,
      skippedDncEmails,
    });
  } catch (error) {
    console.error('SMTP Email Error:', error);
    return res.status(500).json({
      error: `${error.message || 'Failed to send email via SMTP.'}`,
    });
  }
};

export const saveDraftController = async (req, res) => {
  try {
    const { to, subject, body, template_id } = req.body;
    const currentUserId = req.user?.id || 1;

    let targetLead = await prisma.lead.findFirst({ where: { email: to } });
    if (!targetLead) {
      targetLead = await prisma.lead.findFirst();
    }

    if (!targetLead) {
      return res.status(400).json({ error: 'At least one lead is required to save a draft.' });
    }

    const draftLog = await prisma.emailLog.create({
      data: {
        lead_id: targetLead.id,
        sender_user_id: currentUserId,
        recipient_email: to || targetLead.email,
        subject: subject || '(No Subject)',
        body_html: body || '',
        status: 'draft',
      },
    });

    return res.status(201).json({
      message: 'Draft saved to database successfully.',
      draft: draftLog,
    });
  } catch (error) {
    console.error('Save Draft Error:', error);
    return res.status(500).json({ error: 'Failed to save email draft.' });
  }
};

export const getEmailQuotaController = async (req, res) => {
  try {
    const sentToday = await getTodayEmailCount();

    return res.status(200).json({
      sentToday,
      limit: DAILY_EMAIL_LIMIT,
      remaining: Math.max(DAILY_EMAIL_LIMIT - sentToday, 0),
      warningThreshold: EMAIL_WARNING_THRESHOLD,
      warning: sentToday >= EMAIL_WARNING_THRESHOLD,
      capped: sentToday >= DAILY_EMAIL_LIMIT,
    });
  } catch (error) {
    return res.status(200).json({
      sentToday: 0,
      limit: 500,
      remaining: 500,
      warningThreshold: 450,
      warning: false,
      capped: false,
    });
  }
};

export const getEmailLogsController = async (req, res) => {
  try {
    const isAdmin = isAdminUser(req.user);
    const currentUserId = req.user?.id;

    const logWhere = isAdmin
      ? {}
      : {
          sender_user_id: currentUserId,
        };

    const logs = await prisma.emailLog.findMany({
      where: logWhere,
      orderBy: { sent_at: 'desc' },
      include: {
        lead: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            company_name: true,
            email: true,
          },
        },
        sender: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
          },
        },
      },
    });

    const formattedLogs = logs.map((log) => {
      const recipientName = log.lead
        ? `${log.lead.first_name || ''} ${log.lead.last_name || ''}`.trim() || log.lead.company_name
        : log.recipient_email;

      return {
        id: log.id,
        date: log.sent_at
          ? new Date(log.sent_at).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
              hour12: true,
            })
          : 'Draft',
        recipient: recipientName || 'Recipient',
        email: log.recipient_email,
        subject: log.subject,
        status: log.status ? log.status.charAt(0).toUpperCase() + log.status.slice(1) : 'Sent',
        body: log.body_html || '',
        opened_at: log.opened_at,
      };
    });

    return res.status(200).json(formattedLogs);
  } catch (error) {
    console.error('Fetch Email Logs Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve email history.' });
  }
};

export const getSmtpSettingsController = async (req, res) => {
  try {
    const setting = await prisma.smtpSetting.findFirst({
      orderBy: { id: 'desc' },
    });

    if (!setting) {
      return res.status(200).json({
        smtpHost: 'smtp-relay.brevo.com',
        smtpPort: '2525',
        encryption: 'TLS',
        smtpUsername: 'addaae001@smtp-brevo.com',
        smtpPassword: '',
        passwordConfigured: false,
        senderEmail: 'admin@sales-cubetech.cloud',
        fromName: 'Cube Tech Innovations',
      });
    }

    return res.status(200).json({
      smtpHost: setting.smtp_host,
      smtpPort: String(setting.smtp_port),
      encryption: setting.use_tls ? 'TLS' : 'None',
      smtpUsername: setting.smtp_username,
      smtpPassword: '',
      passwordConfigured: Boolean(setting.smtp_password_encrypted),
      senderEmail: setting.from_email,
      fromName: setting.from_name,
    });
  } catch (error) {
    console.error('Fetch SMTP settings error:', error);
    return res.status(500).json({ error: 'Failed to retrieve SMTP settings.' });
  }
};

export const updateSmtpSettingsController = async (req, res) => {
  try {
    const {
      smtpHost,
      smtpPort,
      encryption,
      smtpUsername,
      smtpPassword,
      senderEmail,
      fromName,
    } = req.body;

    const existing = await prisma.smtpSetting.findFirst({
      orderBy: { id: 'desc' },
    });

    let encryptedPassword = existing?.smtp_password_encrypted || '';

    if (smtpPassword && smtpPassword.trim() !== '' && smtpPassword !== '••••••••') {
      encryptedPassword = encryptSecret(smtpPassword.trim());
    }

    const portNumber = parseInt(smtpPort, 10) || 587;
    const useTls = String(encryption).toUpperCase() !== 'NONE';

    const data = {
      smtp_host: smtpHost || existing?.smtp_host || 'smtp-relay.brevo.com',
      smtp_port: portNumber,
      smtp_username: smtpUsername || existing?.smtp_username || '',
      smtp_password_encrypted: encryptedPassword,
      from_name: fromName || existing?.from_name || 'Cube Tech Innovations',
      from_email: senderEmail || existing?.from_email || 'admin@sales-cubetech.cloud',
      use_tls: useTls,
      is_active: true,
    };

    if (existing) {
      await prisma.smtpSetting.update({
        where: { id: existing.id },
        data,
      });
    } else {
      await prisma.smtpSetting.create({
        data,
      });
    }

    return res.status(200).json({
      message: 'SMTP Configuration saved successfully.',
    });
  } catch (error) {
    console.error('Update SMTP settings error:', error);
    return res.status(500).json({ error: 'Failed to save SMTP settings.' });
  }
};

export const testSmtpConnectionController = async (req, res) => {
  try {
    const { testRecipient } = req.body;
    const recipient = testRecipient || req.user?.email || 'admin@sales-cubetech.cloud';

    await testSmtpConnection({
      testRecipient: recipient,
    });

    return res.status(200).json({
      message: `Brevo SMTP Connection test successful! Test email dispatched to ${recipient}.`,
    });
  } catch (error) {
    console.error('Test SMTP Connection Error:', error);
    return res.status(400).json({
      error: `SMTP Test Failed: ${error.message || 'Unable to connect to SMTP server.'}`,
    });
  }
};

export const getTemplatesController = async (req, res) => {
  try {
    let templates = await prisma.emailTemplate.findMany({
      where: { is_active: true },
      orderBy: { updated_at: 'desc' },
    });

    if (templates.length === 0) {
      const userId = req.user?.id || 1;
      const defaults = [
        {
          template_name: 'Cold Outreach — SaaS Founders',
          subject: 'Quick question about your current workflow',
          body_html: "Hi {{first_name}},\n\nI noticed you've been scaling {{company}} recently — congrats on the growth! I wanted to reach out because we've been helping companies like {{company}} significantly improve their lead generation and outreach results.\n\nWould you be open to a quick 15-minute call this week to explore how we might help?\n\nBest regards,\nCube Tech Innovations Team",
          body_text: "Hi {{first_name}},\n\nI noticed you've been scaling {{company}} recently...",
          created_by: userId,
        },
        {
          template_name: 'Follow-Up After Demo',
          subject: 'LeadFlow Demo — Schedule Confirmation',
          body_html: "Hi {{first_name}},\n\nThanks for joining our demo yesterday. Here's a quick recap of what we covered and the next steps we discussed.\n\nWould you like me to send a formal implementation plan for {{company}}?\n\nBest regards,\nCube Tech Innovations Team",
          body_text: "Hi {{first_name}},\n\nThanks for joining our demo yesterday...",
          created_by: userId,
        },
        {
          template_name: 'Re-engagement — 30 Days Inactive',
          subject: 'Still interested in improving your outreach workflow?',
          body_html: "Hi {{first_name}},\n\nIt's been a while! I wanted to circle back with something new that might be relevant to what you're building at {{company}}.\n\nWould it make sense to reconnect this week?\n\nBest regards,\nCube Tech Innovations Team",
          body_text: "Hi {{first_name}},\n\nIt's been a while...",
          created_by: userId,
        },
        {
          template_name: 'Partnership Introduction',
          subject: 'Partnership Opportunity at {{company}}',
          body_html: "Hi {{first_name}},\n\nI'm reaching out because we've been helping companies like {{company}} generate qualified leads at scale with a clean CRM outreach workflow.\n\nWould you be open to exploring a possible partnership?\n\nBest regards,\nCube Tech Innovations Team",
          body_text: "Hi {{first_name}},\n\nI'm reaching out...",
          created_by: userId,
        },
      ];

      for (const d of defaults) {
        await prisma.emailTemplate.create({ data: d });
      }

      templates = await prisma.emailTemplate.findMany({
        where: { is_active: true },
        orderBy: { updated_at: 'desc' },
      });
    }

    const formatted = templates.map((t) => ({
      id: t.id,
      name: t.template_name,
      subject: t.subject,
      body: t.body_html || t.body_text || '',
      modified: new Date(t.updated_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    }));

    return res.status(200).json(formatted);
  } catch (error) {
    console.error('Fetch templates error:', error);
    return res.status(500).json({ error: 'Failed to retrieve email templates.' });
  }
};

export const createTemplateController = async (req, res) => {
  try {
    const { name, subject, body } = req.body;
    const userId = req.user?.id || 1;

    if (!name || !subject || !body) {
      return res.status(400).json({ error: 'Template name, subject, and body are required.' });
    }

    const template = await prisma.emailTemplate.create({
      data: {
        template_name: name,
        subject,
        body_html: body,
        body_text: body,
        created_by: userId,
      },
    });

    return res.status(201).json({
      id: template.id,
      name: template.template_name,
      subject: template.subject,
      body: template.body_html,
      modified: new Date(template.updated_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    });
  } catch (error) {
    console.error('Create template error:', error);
    return res.status(500).json({ error: 'Failed to create email template.' });
  }
};

export const updateTemplateController = async (req, res) => {
  try {
    const templateId = Number(req.params.id);
    const { name, subject, body } = req.body;

    if (!templateId) {
      return res.status(400).json({ error: 'Invalid template ID.' });
    }

    const template = await prisma.emailTemplate.update({
      where: { id: templateId },
      data: {
        ...(name ? { template_name: name } : {}),
        ...(subject ? { subject } : {}),
        ...(body ? { body_html: body, body_text: body } : {}),
      },
    });

    return res.status(200).json({
      id: template.id,
      name: template.template_name,
      subject: template.subject,
      body: template.body_html,
      modified: new Date(template.updated_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    });
  } catch (error) {
    console.error('Update template error:', error);
    return res.status(500).json({ error: 'Failed to update email template.' });
  }
};

export const deleteTemplateController = async (req, res) => {
  try {
    const templateId = Number(req.params.id);
    if (!templateId) {
      return res.status(400).json({ error: 'Invalid template ID.' });
    }

    await prisma.emailTemplate.update({
      where: { id: templateId },
      data: { is_active: false },
    });

    return res.status(200).json({ message: 'Template deleted successfully.' });
  } catch (error) {
    console.error('Delete template error:', error);
    return res.status(500).json({ error: 'Failed to delete template.' });
  }
};