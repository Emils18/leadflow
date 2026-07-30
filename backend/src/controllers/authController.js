import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../utils/db.js';
import { sendMail } from '../utils/mailer.js';

export const login = async (req, res) => {
  const { email, password, rememberMe } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required fields.' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid login credentials.' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ error: 'Your account has been deactivated.' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid login credentials.' });
    }

    const tokenExpiry = rememberMe ? '30d' : '8h';

    const token = jwt.sign(
      { userId: user.id, role: user.role.role_name },
      process.env.JWT_SECRET || 'temporary_signing_secret_for_jwt_leadflow',
      { expiresIn: tokenExpiry }
    );

    await prisma.user.update({
      where: { id: user.id },
      data: { last_login_at: new Date() },
    });

    return res.json({
      token,
      user: {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        avatar_initials: user.avatar_initials,
        role: {
          role_name: user.role.role_name,
          can_manage_leads: user.role.can_manage_leads,
          can_send_email: user.role.can_send_email,
        },
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error during authentication.' });
  }
};

export const getSession = async (req, res) => {
  try {
    const { id, first_name, last_name, email, avatar_initials, role } = req.user;
    return res.json({
      user: {
        id,
        first_name,
        last_name,
        email,
        avatar_initials,
        role: {
          role_name: role.role_name,
          can_manage_leads: role.can_manage_leads,
          can_send_email: role.can_send_email,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve session context.' });
  }
};

export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Please enter your registered email address.' });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || user.status !== 'active') {
      return res.status(200).json({
        message: 'If that email address is registered, password reset instructions have been sent.',
      });
    }

    const secret = (process.env.JWT_SECRET || 'temporary_signing_secret_for_jwt_leadflow') + user.password_hash;
    const resetToken = jwt.sign(
      { userId: user.id, email: user.email, type: 'reset' },
      secret,
      { expiresIn: '15m' }
    );

    const resetHtml = `
      <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 500px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #1e293b; margin-bottom: 16px;">LeadFlow CRM Password Reset</h2>
        <p style="color: #475569; line-height: 1.6;">Hello ${user.first_name},</p>
        <p style="color: #475569; line-height: 1.6;">Copy your security reset code below:</p>
        <div style="background-color: #f1f5f9; padding: 15px; border-radius: 8px; text-align: center; font-size: 13px; font-family: monospace; font-weight: bold; color: #2563eb; margin: 20px 0; word-break: break-all;">
          ${resetToken}
        </div>
        <p style="color: #64748b; font-size: 12px;">This code expires in 15 minutes.</p>
      </div>
    `;

    try {
      await sendMail({
        to: user.email,
        subject: 'LeadFlow CRM — Password Reset Code',
        text: `Your password reset code is: ${resetToken}`,
        html: resetHtml,
      });
    } catch (mailErr) {
      console.error('SMTP Reset Mail Send Error:', mailErr);
    }

    return res.status(200).json({
      message: 'Password reset code sent to your email. Check your inbox.',
      userId: user.id,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ error: 'Failed to process password reset request.' });
  }
};

export const resetPasswordWithToken = async (req, res) => {
  const { userId, resetToken, new_password } = req.body;

  if (!userId || !resetToken || !new_password) {
    return res.status(400).json({ error: 'User ID, reset code, and new password are required.' });
  }

  if (new_password.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: Number(userId) } });

    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    const secret = (process.env.JWT_SECRET || 'temporary_signing_secret_for_jwt_leadflow') + user.password_hash;

    try {
      jwt.verify(resetToken, secret);
    } catch (err) {
      return res.status(400).json({ error: 'Reset code is invalid or has expired. Please request a new one.' });
    }

    const newPasswordHash = await bcrypt.hash(new_password, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: { password_hash: newPasswordHash },
    });

    return res.status(200).json({ message: 'Password updated successfully! You can now log in.' });
  } catch (error) {
    console.error('Reset password with token error:', error);
    return res.status(500).json({ error: 'Failed to update password.' });
  }
};