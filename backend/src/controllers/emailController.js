import prisma from '../utils/db.js';
import { sendMail, testSmtpConnection } from '../utils/mailer.js';
import { isAdminUser } from '../middleware/auth.js';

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

const getActiveSmtpConfig = async () => {
  try {
    const setting = await prisma.smtpSetting.findFirst({
      where: { is_active: true },
      orderBy: { id: 'desc' },
    });

    if (setting) {
      return {
        host: setting.smtp_host,
        port: setting.smtp_port,
        user: setting.smtp_username,
        pass: setting.smtp_password_encrypted,
        fromEmail: setting.from_email,
        fromName: setting.from_name,
      };
    }
  } catch (e) {
    console.error('Error fetching SMTP settings from DB:', e);
  }

  return {
    host: process.env.CUBETECH_SMTP_HOST || 'smtp-relay.brevo.com',
    port: Number(process.env.CUBETECH_SMTP_PORT) || 2525,
    user: process.env.CUBETECH_SMTP_USER || 'addaae001@smtp-brevo.com',
    pass: process.env.CUBETECH_SMTP_PASS,
    fromEmail: process.env.CUBETECH_SMTP_FROM || 'admin@sales-cubetech.cloud',
    fromName: process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations',
  };
};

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

    const smtpConfig = await getActiveSmtpConfig();

    let validTemplateId = null;
    if (template_id && !isNaN(Number(template_id))) {
      try {
        const dbTemplate = await prisma.emailTemplate.findUnique({
          where: { id: Number(template_id) },
        });
        if (dbTemplate) validTemplateId = dbTemplate.id;
      } catch (e) {}
    }

    let activeSenderEmail = fromEmail || smtpConfig.fromEmail || 'admin@sales-cubetech.cloud';
    let activeSenderName = fromName || smtpConfig.fromName || 'Cube Tech Innovations';

    const createdLogs = [];

    for (const email of recipientEmails) {
      let targetLead = null;

      try {
        if (lead_id) {
          targetLead = await prisma.lead.findUnique({ where: { id: Number(lead_id) } });
        }

        if (!targetLead) {
          targetLead = await prisma.lead.findUnique({ where: { email } });
        }

        if (!targetLead) {
          let source = await prisma.leadSource.findFirst();
          if (!source) {
            source = await prisma.leadSource.create({
              data: { source_name: 'Outreach Campaign', description: 'Created via campaign send' },
            });
          }

          let status = await prisma.leadStatus.findFirst({ where: { status_name: 'Emailed' } });
          if (!status) status = await prisma.leadStatus.findFirst();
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

      // Transmit real email via Nodemailer SMTP
      await sendMail({
        to: email,
        subject: personalizedSubject,
        text: plainTextBody,
        html: htmlBody,
        fromName: activeSenderName,
        fromEmail: activeSenderEmail,
      });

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

          await prisma.lead.update({
            where: { id: targetLead.id },
            data: { last_contacted_at: new Date() },
          });

          await prisma.leadActivity.create({
            data: {
              lead_id: targetLead.id,
              user_id: currentUserId,
              activity_type: 'email_sent',
              description: `Sent email: "${personalizedSubject}"`,
            },
          });
        } catch (dbErr) {
          console.error('DB log creation warning:', dbErr);
        }
      }
    }

    return res.status(200).json({
      message: 'Email sent successfully via SMTP.',
      logs: createdLogs,
    });
  } catch (error) {
    console.error('SMTP Email Error:', error);
    return res.status(500).json({
      error: `${error.message || 'Failed to send email via SMTP.'}`,
    });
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
    console.error('Fetch Email Quota Error:', error);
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
    const currentUserEmail = req.user?.email;

    const logWhere = isAdmin
      ? {}
      : {
          OR: [
            { sender_user_id: currentUserId },
            { sender: { email: currentUserEmail } },
            { lead: { assigned_user_id: currentUserId } },
          ],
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
          : '',
        recipient: recipientName || 'Recipient',
        email: log.recipient_email,
        subject: log.subject,
        status: log.status ? log.status.charAt(0).toUpperCase() + log.status.slice(1) : 'Sent',
        body: log.body_html ? log.body_html.replace(/<br\s*[\/]?>/gi, '\n') : '',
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
      where: { is_active: true },
      orderBy: { id: 'desc' },
    });

    if (!setting) {
      return res.status(200).json({
        smtpHost: process.env.CUBETECH_SMTP_HOST || 'smtp-relay.brevo.com',
        smtpPort: String(process.env.CUBETECH_SMTP_PORT || '2525'),
        encryption: (process.env.CUBETECH_SMTP_SECURE || 'tls').toUpperCase(),
        smtpUsername: process.env.CUBETECH_SMTP_USER || '',
        smtpPassword: '',
        senderEmail: process.env.CUBETECH_SMTP_FROM || 'admin@sales-cubetech.cloud',
        fromName: process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations',
      });
    }

    return res.status(200).json({
      smtpHost: setting.smtp_host,
      smtpPort: String(setting.smtp_port),
      encryption: setting.use_tls ? 'TLS' : 'SSL',
      smtpUsername: setting.smtp_username,
      smtpPassword: setting.smtp_password_encrypted || '',
      senderEmail: setting.from_email,
      fromName: setting.from_name,
    });
  } catch (error) {
    console.error('Fetch SMTP Settings Error:', error);
    return res.status(500).json({ error: 'Failed to load SMTP configuration.' });
  }
};

export const updateSmtpSettingsController = async (req, res) => {
  try {
    const { smtpHost, smtpPort, encryption, smtpUsername, smtpPassword, senderEmail, fromName } = req.body;

    if (!smtpHost || !smtpPort || !senderEmail) {
      return res.status(400).json({ error: 'SMTP Host, SMTP Port, and Sender Email are required.' });
    }

    const existing = await prisma.smtpSetting.findFirst({ orderBy: { id: 'desc' } });

    let updated;
    const isTls = String(encryption).toUpperCase() !== 'SSL';

    if (existing) {
      updated = await prisma.smtpSetting.update({
        where: { id: existing.id },
        data: {
          smtp_host: smtpHost,
          smtp_port: Number(smtpPort),
          smtp_username: smtpUsername || '',
          smtp_password_encrypted: smtpPassword || existing.smtp_password_encrypted,
          from_name: fromName || 'Cube Tech Innovations',
          from_email: senderEmail,
          use_tls: isTls,
          is_active: true,
        },
      });
    } else {
      updated = await prisma.smtpSetting.create({
        data: {
          smtp_host: smtpHost,
          smtp_port: Number(smtpPort),
          smtp_username: smtpUsername || '',
          smtp_password_encrypted: smtpPassword || '',
          from_name: fromName || 'Cube Tech Innovations',
          from_email: senderEmail,
          use_tls: isTls,
          is_active: true,
        },
      });
    }

    return res.status(200).json({
      message: 'SMTP Configuration saved successfully.',
      setting: updated,
    });
  } catch (error) {
    console.error('Save SMTP Settings Error:', error);
    return res.status(500).json({ error: 'Failed to save SMTP configuration.' });
  }
};

export const testSmtpConnectionController = async (req, res) => {
  try {
    const { smtpHost, smtpPort, encryption, smtpUsername, smtpPassword, senderEmail, fromName, testRecipient } = req.body;
    const recipient = testRecipient || req.user?.email || senderEmail;

    let realPassword = smtpPassword;

    if (!realPassword || realPassword.trim() === '' || realPassword === '••••••••' || realPassword.includes('••')) {
      const dbSetting = await prisma.smtpSetting.findFirst({
        where: { is_active: true },
        orderBy: { id: 'desc' },
      });
      if (dbSetting && dbSetting.smtp_password_encrypted) {
        realPassword = dbSetting.smtp_password_encrypted;
      } else {
        realPassword = process.env.CUBETECH_SMTP_PASS;
      }
    }

    await testSmtpConnection({
      host: smtpHost,
      port: Number(smtpPort),
      encryption,
      username: smtpUsername,
      password: realPassword,
      fromEmail: senderEmail,
      fromName,
      testRecipient: recipient,
    });

    return res.status(200).json({
      message: `SMTP Connection test successful! Test email dispatched to ${recipient}.`,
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