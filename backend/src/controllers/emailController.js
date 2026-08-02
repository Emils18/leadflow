import prisma from '../utils/db.js';
import { sendMail, testSmtpConnection, getActiveSmtpConfig } from '../utils/mailer.js';
import { DAILY_EMAIL_LIMIT, EMAIL_WARNING_THRESHOLD, getTodayEmailCount } from '../utils/emailQuota.js';
import { encryptSecret, decryptSecret } from '../utils/crypto.js';

export const sendEmailController = async (req, res) => {
  try {
    const { to, subject, body, lead_id, template_id, fromEmail, fromName } = req.body;
    const userId = req.user?.id;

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
      return res.status(429).json({
        error: `Sending ${recipientEmails.length} email(s) would exceed the daily limit of ${DAILY_EMAIL_LIMIT} (${sentToday} already sent today). Reduce the recipient count or try again tomorrow.`,
      });
    }

    const smtpConfig = await getActiveSmtpConfig();

    if (!smtpConfig.host || !smtpConfig.user || !smtpConfig.pass || !smtpConfig.fromEmail) {
      return res.status(400).json({
        error:
          'Email sending is not configured. Please contact your administrator to set up the email (SMTP) configuration in Settings.',
      });
    }

    const htmlBody = body.replace(/\n/g, '<br>');

    // Safely check if template_id exists in database to prevent Foreign Key errors
    let validTemplateId = null;
    if (template_id) {
      const dbTemplate = await prisma.emailTemplate.findUnique({
        where: { id: Number(template_id) },
      });
      if (dbTemplate) {
        validTemplateId = dbTemplate.id;
      }
    }

    // Send email via Brevo SMTP transporter
    await sendMail({
      to: recipientEmails.join(', '),
      subject,
      text: body,
      html: htmlBody,
      fromName,
      fromEmail,
    });

    const createdLogs = [];

    for (const email of recipientEmails) {
      let targetLeadId = lead_id ? Number(lead_id) : null;

      if (!targetLeadId) {
        const foundLead = await prisma.lead.findUnique({ where: { email } });
        if (foundLead) {
          targetLeadId = foundLead.id;
        }
      }

      if (targetLeadId) {
        const log = await prisma.emailLog.create({
          data: {
            lead_id: targetLeadId,
            sender_user_id: userId || 1,
            template_id: validTemplateId,
            recipient_email: email,
            subject,
            body_html: htmlBody,
            status: 'sent',
            sent_at: new Date(),
          },
          include: {
            lead: true,
          },
        });

        createdLogs.push(log);

        await prisma.lead.update({
          where: { id: targetLeadId },
          data: { last_contacted_at: new Date() },
        });

        await prisma.leadActivity.create({
          data: {
            lead_id: targetLeadId,
            user_id: userId || 1,
            activity_type: 'email_sent',
            description: `Sent email: "${subject}"`,
          },
        });
      }
    }

    return res.status(200).json({
      message: 'Email sent successfully via SMTP.',
      logs: createdLogs,
    });
  } catch (error) {
    console.error('SMTP Email Error:', error);
    return res.status(500).json({
      error: `${error.message || 'Failed to send email via SMTP.'} Please contact your administrator to verify the email (SMTP) configuration.`,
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
    return res.status(500).json({ error: 'Failed to load email sending quota.' });
  }
};

export const getEmailLogsController = async (req, res) => {
  try {
    const logs = await prisma.emailLog.findMany({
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
        senderEmail: process.env.CUBETECH_SMTP_FROM || 'act.cminguito@gmail.com',
        fromName: process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations',
      });
    }

    return res.status(200).json({
      smtpHost: setting.smtp_host,
      smtpPort: String(setting.smtp_port),
      encryption: setting.use_tls ? 'TLS' : 'SSL',
      smtpUsername: setting.smtp_username,
      smtpPassword: decryptSecret(setting.smtp_password_encrypted),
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
          smtp_password_encrypted: smtpPassword ? encryptSecret(smtpPassword) : existing.smtp_password_encrypted,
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
          smtp_password_encrypted: smtpPassword ? encryptSecret(smtpPassword) : '',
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
    const recipient = testRecipient || req.user?.email;

    await testSmtpConnection({
      host: smtpHost,
      port: smtpPort,
      encryption,
      username: smtpUsername,
      password: smtpPassword,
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