import nodemailer from 'nodemailer';
import prisma from './db.js';
import { decryptSecret } from './crypto.js';

export async function getActiveSmtpConfig() {
  const setting = await prisma.smtpSetting.findFirst({
    where: { is_active: true },
    orderBy: { id: 'desc' },
  });

  if (setting) {
    return {
      host: setting.smtp_host,
      port: setting.smtp_port,
      secure: !setting.use_tls,
      user: setting.smtp_username,
      pass: decryptSecret(setting.smtp_password_encrypted),
      fromEmail: setting.from_email,
      fromName: setting.from_name,
    };
  }

  return {
    host: process.env.CUBETECH_SMTP_HOST || 'smtp-relay.brevo.com',
    port: Number(process.env.CUBETECH_SMTP_PORT) || 2525,
    secure: false,
    user: process.env.CUBETECH_SMTP_USER,
    pass: process.env.CUBETECH_SMTP_PASS,
    fromEmail: process.env.CUBETECH_SMTP_FROM || 'act.cminguito@gmail.com',
    fromName: process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations',
  };
}

export async function sendMail({ to, subject, text, html, fromName, fromEmail }) {
  const config = await getActiveSmtpConfig();

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure || config.port === 465,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });

  // Always use the configured/authorized sender email for 'From' to ensure delivery
  const verifiedSenderEmail = config.fromEmail;
  const senderName = fromName || config.fromName;

  const mailOptions = {
    from: `"${senderName}" <${verifiedSenderEmail}>`,
    to,
    subject,
    text: text || '',
    html: html || (text ? text.replace(/\n/g, '<br>') : ''),
  };

  // If a custom email was provided in the UI, set it as Reply-To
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
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });

  // Verify SMTP server credentials & connection
  await transporter.verify();

  if (testRecipient) {
    const senderName = fromName || process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations';
    const senderAddress = fromEmail || process.env.CUBETECH_SMTP_FROM || 'act.cminguito@gmail.com';

    await transporter.sendMail({
      from: `"${senderName}" <${senderAddress}>`,
      to: testRecipient,
      subject: 'LeadFlow CRM — SMTP Connection Test Successful',
      text: 'This is an automated test email confirming that your SMTP connection settings are valid.',
      html: '<p>This is an automated test email confirming that your <strong>SMTP connection settings</strong> are valid and operational.</p>',
    });
  }

  return true;
}
