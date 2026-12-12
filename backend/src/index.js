import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/authRoutes.js';
import leadRoutes from './routes/leadRoutes.js';
import importRoutes from './routes/importRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import leadDetailsRoutes from './routes/leadDetailsRoutes.js';
import userRoutes from './routes/userRoutes.js';
import emailRoutes from './routes/emailRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';

dotenv.config();

// Startup Security Hardening Check (Item 12.1)
const REQUIRED_ENV_SECRETS = ['JWT_SECRET', 'SMTP_ENCRYPTION_KEY'];
const missingEnvSecrets = [];

if (process.env.NODE_ENV === 'production') {
  REQUIRED_ENV_SECRETS.forEach((secretKey) => {
    if (!process.env[secretKey]) {
      missingEnvSecrets.push(secretKey);
    }
  });

  if (missingEnvSecrets.length > 0) {
    console.error(`FATAL SECURITY ERROR: Missing environment secrets in production: ${missingEnvSecrets.join(', ')}`);
    process.exit(1);
  }
}

const app = express();

// Configurable CORS Allowlist with Production Fallbacks (Item 12.2)
const defaultOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:5000',
  'https://crm.cubetech.cloud','https://leadflow-crm-beryl.vercel.app',
];

const envOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : [];

const allowedOrigins = [...new Set([...defaultOrigins, ...envOrigins])];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

// Payload limit configured for high-res assets & HTML templates
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Expose API routes
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/imports', importRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/lead-details', leadDetailsRoutes);
app.use('/api/users', userRoutes);
app.use('/api/emails', emailRoutes);
app.use('/api/settings', settingsRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  return res.status(500).json({ error: err?.message || 'Internal system server error.' });
});

if (!process.env.VERCEL) {
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`LeadFlow Secure Engine running on port ${PORT}`);
});
}
export default app;
