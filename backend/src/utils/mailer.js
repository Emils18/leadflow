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