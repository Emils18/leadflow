import nodemailer from 'nodemailer';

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

  // Always use the authorized Brevo sender email for 'From' to ensure delivery
  const verifiedSenderEmail = process.env.CUBETECH_SMTP_FROM || 'act.cminguito@gmail.com';
  const senderName = fromName || process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations';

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
  });

  // Verify SMTP server credentials & connection
  await transporter.verify();

  if (testRecipient) {
    const senderName = fromName || process.env.CUBETECH_SMTP_FROM_NAME || 'Cube Tech Innovations';
    const senderAddress = process.env.CUBETECH_SMTP_FROM || 'act.cminguito@gmail.com';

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