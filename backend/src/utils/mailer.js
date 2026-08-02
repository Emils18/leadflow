import nodemailer from 'nodemailer';
import path from 'path';
import fs from 'fs';

export async function sendMail({ to, subject, text, html, fromName, fromEmail }) {
  const host = process.env.CUBETECH_SMTP_HOST || 'smtp-relay.brevo.com';
  const port = Number(process.env.CUBETECH_SMTP_PORT) || 2525;
  const user = process.env.CUBETECH_SMTP_USER;
  const pass = process.env.CUBETECH_SMTP_PASS;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });

  const verifiedSenderEmail = process.env.CUBETECH_SMTP_FROM || 'admin@sales-cubetech.cloud';
  const senderName = fromName || process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations';

  // Check if logo exists in frontend/public/logo.png for CID attachment
  const logoPath = path.resolve(process.cwd(), '../frontend/public/logo.png');
  const hasLogoFile = fs.existsSync(logoPath);

  const companyFooterHtml = `
    <br><br>
    <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-family: Arial, sans-serif;">
      <table border="0" cellpadding="0" cellspacing="0" style="width: 100%; max-width: 500px;">
        <tr>
          <td>
            ${
              hasLogoFile
                ? `<img src="cid:cubetech_logo" alt="Cube Tech Innovations" style="max-height: 40px; width: auto; display: block; margin-bottom: 8px;" />`
                : `<div style="display: inline-block; padding: 8px 16px; background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; font-weight: bold; color: #0284c7; font-size: 16px;">
                    💠 Cube Tech Innovations
                   </div>`
            }
            <p style="font-size: 13px; font-weight: bold; color: #0f172a; margin: 6px 0 2px 0; font-family: Arial, sans-serif;">
              ${senderName}
            </p>
            <p style="font-size: 11px; color: #64748b; margin: 0; font-family: Arial, sans-serif;">
              Cube Tech Innovations Sales & Outreach Engine
            </p>
          </td>
        </tr>
      </table>
    </div>
  `;

  const fullHtmlBody = (html || (text ? text.replace(/\n/g, '<br>') : '')) + companyFooterHtml;

  const mailOptions = {
    from: `"${senderName}" <${verifiedSenderEmail}>`,
    to,
    subject,
    text: text || '',
    html: fullHtmlBody,
    attachments: hasLogoFile
      ? [
          {
            filename: 'logo.png',
            path: logoPath,
            cid: 'cubetech_logo',
          },
        ]
      : [],
  };

  if (fromEmail && fromEmail !== verifiedSenderEmail) {
    mailOptions.replyTo = fromEmail;
  }

  return await transporter.sendMail(mailOptions);
}

export async function testSmtpConnection({ host, port, encryption, username, password, fromEmail, fromName, testRecipient }) {
  const smtpHost = host || process.env.CUBETECH_SMTP_HOST || 'smtp-relay.brevo.com';
  const smtpPort = Number(port) || Number(process.env.CUBETECH_SMTP_PORT) || 2525;
  const smtpUser = username || process.env.CUBETECH_SMTP_USER;
  const smtpPass = password || process.env.CUBETECH_SMTP_PASS;
  const isSecure = encryption === 'SSL' || smtpPort === 465;

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: isSecure,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  await transporter.verify();

  if (testRecipient) {
    const senderName = fromName || process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations';
    const senderAddress = process.env.CUBETECH_SMTP_FROM || 'admin@sales-cubetech.cloud';

    await transporter.sendMail({
      from: `"${senderName}" <${senderAddress}>`,
      to: testRecipient,
      subject: 'Cube Tech Innovations — SMTP Connection Test Successful',
      text: 'This is an automated test email confirming that your SMTP connection settings are valid.',
      html: '<p>This is an automated test email confirming that your <strong>SMTP connection settings</strong> are valid and operational.</p>',
    });
  }

  return true;
}