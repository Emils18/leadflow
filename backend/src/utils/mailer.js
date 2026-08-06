import nodemailer from 'nodemailer';
import path from 'path';
import fs from 'fs';
import prisma from './db.js';
import { decryptSecret } from './crypto.js';

export async function sendMail({ to, subject, text, html, fromName, fromEmail }) {
  const activeSetting = await prisma.smtpSetting.findFirst({
    where: { is_active: true },
    orderBy: { id: 'desc' },
  });

  let host = process.env.CUBETECH_SMTP_HOST || 'smtp-relay.brevo.com';
  let port = Number(process.env.CUBETECH_SMTP_PORT) || 2525;
  let user = process.env.CUBETECH_SMTP_USER || 'addaae001@smtp-brevo.com';
  let pass = process.env.CUBETECH_SMTP_PASS;
  let senderName = fromName || process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations';
  let senderEmail = fromEmail || process.env.CUBETECH_SMTP_FROM || 'admin@sales-cubetech.cloud';
  let logoUrl = process.env.CUBETECH_LOGO_URL || 'https://crm.cubetech.cloud/logo.png';

  if (activeSetting) {
    host = activeSetting.smtp_host || host;
    port = Number(activeSetting.smtp_port) || port;
    user = activeSetting.smtp_username || user;
    if (activeSetting.smtp_password_encrypted) {
      try {
        pass = decryptSecret(activeSetting.smtp_password_encrypted) || pass;
      } catch (e) {
        pass = activeSetting.smtp_password_encrypted || pass;
      }
    }
    senderName = activeSetting.from_name || senderName;
    senderEmail = activeSetting.from_email || senderEmail;
  }

  const isSecure = port === 465;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: isSecure,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  const verifiedBrevoSender = process.env.CUBETECH_SMTP_FROM || 'act.cminguito@gmail.com';

  const logoPath = path.resolve(process.cwd(), '../frontend/public/logo.png');
  const hasLocalLogoFile = fs.existsSync(logoPath);

  const rawBodyContent = html || (text ? text.replace(/\n/g, '<br>') : '');

  // 600px Responsive HTML Email Card Container with Dynamic Logo
  const cardWrappedHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        img { max-width: 100% !important; height: auto !important; border-radius: 8px; }
        a { color: #2563eb; text-decoration: none; font-weight: 600; }
      </style>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; padding: 36px 12px;">
        <tr>
          <td align="center">
            <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
              
              <!-- Card Header Logo -->
              <tr>
                <td style="padding: 24px 32px 18px 32px; border-bottom: 1px solid #f1f5f9; background-color: #ffffff;">
                  <table border="0" cellpadding="0" cellspacing="0" width="100%">
                    <tr>
                      <td>
                        ${
                          hasLocalLogoFile
                            ? `<img src="cid:cubetech_logo" alt="${senderName}" style="max-height: 40px; width: auto; display: block;" />`
                            : `<img src="${logoUrl}" alt="${senderName}" style="max-height: 40px; width: auto; display: block;" onerror="this.style.display='none'" />`
                        }
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Card Email Body -->
              <tr>
                <td style="padding: 32px; color: #1e293b; font-size: 15px; line-height: 1.65;">
                  ${rawBodyContent}
                </td>
              </tr>

              <!-- Card Footer Logo & Branding -->
              <tr>
                <td style="padding: 24px 32px; background-color: #f8fafc; border-top: 1px solid #f1f5f9; text-align: center;">
                  ${
                    hasLocalLogoFile
                      ? `<img src="cid:cubetech_logo" alt="${senderName}" style="max-height: 32px; width: auto; margin: 0 auto 8px auto; display: block;" />`
                      : `<img src="${logoUrl}" alt="${senderName}" style="max-height: 32px; width: auto; margin: 0 auto 8px auto; display: block;" onerror="this.style.display='none'" />`
                  }
                  <p style="font-size: 13px; font-weight: bold; color: #334155; margin: 4px 0 2px 0;">${senderName}</p>
                  <p style="font-size: 11px; color: #94a3b8; margin: 0;">Cube Tech Innovations Sales & Outreach Engine</p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const mailOptions = {
    from: `"${senderName}" <${verifiedBrevoSender}>`,
    to,
    subject,
    text: text || '',
    html: cardWrappedHtml,
    replyTo: senderEmail || verifiedBrevoSender,
    attachments: hasLocalLogoFile
      ? [
          {
            filename: 'logo.png',
            path: logoPath,
            cid: 'cubetech_logo',
          },
        ]
      : [],
  };

  return await transporter.sendMail(mailOptions);
}

export async function testSmtpConnection({ host, port, encryption, username, password, fromEmail, fromName, testRecipient }) {
  const smtpHost = host || process.env.CUBETECH_SMTP_HOST || 'smtp-relay.brevo.com';
  const smtpPort = Number(port) || Number(process.env.CUBETECH_SMTP_PORT) || 2525;
  const smtpUser = (username && username.trim()) || process.env.CUBETECH_SMTP_USER || 'addaae001@smtp-brevo.com';

  let smtpPass = password;
  if (!smtpPass || smtpPass.trim() === '' || smtpPass === '••••••••' || smtpPass.includes('••')) {
    const activeSetting = await prisma.smtpSetting.findFirst({ where: { is_active: true }, orderBy: { id: 'desc' } });
    if (activeSetting && activeSetting.smtp_password_encrypted) {
      try {
        smtpPass = decryptSecret(activeSetting.smtp_password_encrypted);
      } catch (e) {
        smtpPass = activeSetting.smtp_password_encrypted;
      }
    } else {
      smtpPass = process.env.CUBETECH_SMTP_PASS;
    }
  }

  const isSecure = encryption === 'SSL' || smtpPort === 465;

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: isSecure,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  await transporter.verify();

  if (testRecipient) {
    const senderName = fromName || process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations';
    const senderAddress = fromEmail || process.env.CUBETECH_SMTP_FROM || 'admin@sales-cubetech.cloud';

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