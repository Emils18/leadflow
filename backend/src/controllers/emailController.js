import prisma from '../utils/db.js';
import { sendMail } from '../utils/mailer.js';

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
    return res.status(500).json({ error: error.message || 'Failed to send email via SMTP.' });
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