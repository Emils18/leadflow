import nodemailer from 'nodemailer';
import path from 'path';
import fs from 'fs';
import prisma from './db.js';
import { decryptSecret } from './crypto.js';

async function resolveSmtpConfig() {
  try {
    const dbSetting = await prisma.smtpSetting.findFirst({ orderBy: { id: 'desc' } });
    const dbPass = dbSetting?.smtp_password_encrypted ? decryptSecret(dbSetting.smtp_password_encrypted) : '';
    if (dbSetting?.smtp_host && dbSetting?.smtp_username && dbPass) {
      return {
        host: dbSetting.smtp_host,
        port: Number(dbSetting.smtp_port) || 587,
        user: dbSetting.smtp_username,
        pass: dbPass,
        fromEmail: dbSetting.from_email,
        fromName: dbSetting.from_name,
      };
    }
  } catch (e) {
    console.error('Failed reading DB SMTP settings:', e.message);
  }
  return {
    host: process.env.CUBETECH_SMTP_HOST || 'smtp-relay.brevo.com',
    port: Number(process.env.CUBETECH_SMTP_PORT) || 2525,
    user: process.env.CUBETECH_SMTP_USER || '',
    pass: process.env.CUBETECH_SMTP_PASS || '',
    fromEmail: process.env.CUBETECH_SMTP_FROM || 'admin@sales-cubetech.cloud',
    fromName: process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations',
  };
}

export async function sendMail({ to, subject, text, html, fromName, fromEmail }) {
  // Read SMTP configuration purely from environment variables (No hardcoded secrets)
  const smtp = await resolveSmtpConfig();

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  const verifiedBrevoSender = smtp.fromEmail || 'admin@sales-cubetech.cloud';
  const senderName = fromName || smtp.fromName || 'Cube Tech Innovations';
  const replyToEmail = fromEmail || smtp.fromEmail || 'admin@sales-cubetech.cloud';

  // Find logo file across common root/frontend folder paths
  const possibleLogoPaths = [
    path.resolve(process.cwd(), '../frontend/public/logo.png'),
    path.resolve(process.cwd(), 'frontend/public/logo.png'),
    path.resolve(process.cwd(), 'public/logo.png'),
    path.resolve(process.cwd(), 'src/public/logo.png'),
  ];
  const logoPath = possibleLogoPaths.find((p) => fs.existsSync(p));
  const hasLocalLogoFile = Boolean(logoPath);

  let processedBodyHtml = html || (text ? text.replace(/\n/g, '<br>') : '');
  const inlineAttachments = [];

  // Automatically convert base64 images in HTML body to trusted CID attachments for Gmail
  const base64ImgRegex = /<img([^>]+)src=["']data:image\/(png|jpeg|jpg|gif|webp);base64,([^"']+)["']([^>]*)>/gi;
  let matchCount = 0;

  processedBodyHtml = processedBodyHtml.replace(
    base64ImgRegex,
    (match, beforeSrc, imageType, base64Data, afterSrc) => {
      matchCount += 1;
      const cidName = `inline_body_img_${matchCount}_${Date.now()}`;

      inlineAttachments.push({
        filename: `image_${matchCount}.${imageType}`,
        content: Buffer.from(base64Data, 'base64'),
        cid: cidName,
      });

      return `<img${beforeSrc}src="cid:${cidName}"${afterSrc}>`;
    }
  );

  if (hasLocalLogoFile) {
    inlineAttachments.push({
      filename: 'logo.png',
      path: logoPath,
      cid: 'cubetech_logo',
    });
  }

  // Responsive 600px HTML Email Card Container with Dynamic Logo
  const companyFooterHtml = `
    <br><br>
    <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-family: Arial, sans-serif;">
      <table border="0" cellpadding="0" cellspacing="0" style="width: 100%; max-width: 500px;">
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
                            : `<div style="font-size: 18px; font-weight: 800; color: #0284c7; letter-spacing: -0.3px;">💠 Cube Tech Innovations</div>`
                        }
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Card Email Body -->
              <tr>
                <td style="padding: 32px; color: #1e293b; font-size: 15px; line-height: 1.65;">
                  ${processedBodyHtml}
                </td>
              </tr>

              <!-- Card Footer -->
              <tr>
                <td style="padding: 20px 32px; background-color: #f8fafc; border-top: 1px solid #f1f5f9; text-align: center;">
                  <p style="font-size: 13px; font-weight: bold; color: #334155; margin: 0 0 3px 0;">${senderName}</p>
                  <p style="font-size: 11px; color: #94a3b8; margin: 0;">Cube Tech Innovations Sales & Outreach Engine</p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </div>
  `;

  const mailOptions = {
    from: `"${senderName}" <${verifiedBrevoSender}>`,
    to,
    subject,
    text: text || '',
    html: companyFooterHtml,
    replyTo: replyToEmail,
    attachments: inlineAttachments,
  };

  return await transporter.sendMail(mailOptions);
}

export async function testSmtpConnection({ testRecipient, fromName, fromEmail }) {
  const smtp = await resolveSmtpConfig();

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  await transporter.verify();

  if (testRecipient) {
    const verifiedBrevoSender = smtp.fromEmail || 'admin@sales-cubetech.cloud';
    const senderName = fromName || smtp.fromName || 'Cube Tech Innovations';
    const replyToEmail = fromEmail || smtp.fromEmail || 'admin@sales-cubetech.cloud';

    await transporter.sendMail({
      from: `"${senderName}" <${verifiedBrevoSender}>`,
      to: testRecipient,
      subject: 'Cube Tech Innovations — SMTP Connection Test Successful',
      text: 'This is an automated test email confirming that your Brevo SMTP connection is active.',
      html: '<p>This is an automated test email confirming that your <strong>Brevo SMTP connection</strong> is active and operational.</p>',
      replyTo: replyToEmail,
    });
  }

  return true;
}