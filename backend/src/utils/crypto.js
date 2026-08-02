import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';

function getKey() {
  const secret =
    process.env.SMTP_ENCRYPTION_KEY || process.env.JWT_SECRET || 'leadflow_fallback_encryption_key';

  return crypto.createHash('sha256').update(secret).digest();
}

export function encryptSecret(plainText) {
  if (!plainText) return '';

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);

  const encrypted = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return ['v1', iv.toString('base64'), authTag.toString('base64'), encrypted.toString('base64')].join(':');
}

export function decryptSecret(storedValue) {
  if (!storedValue) return '';

  const parts = String(storedValue).split(':');

  if (parts.length !== 4 || parts[0] !== 'v1') {
    // Legacy/plaintext value saved before encryption was introduced.
    return storedValue;
  }

  try {
    const [, ivB64, authTagB64, dataB64] = parts;
    const decipher = crypto.createDecipheriv(ALGORITHM, getKey(), Buffer.from(ivB64, 'base64'));
    decipher.setAuthTag(Buffer.from(authTagB64, 'base64'));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64')),
      decipher.final(),
    ]);

    return decrypted.toString('utf8');
  } catch (error) {
    console.error('Failed to decrypt stored secret:', error);
    return '';
  }
}
