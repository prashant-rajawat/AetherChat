/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32; // 256 bits
const IV_LENGTH = 12; // 96 bits recommended for GCM

let cachedMasterKey: Buffer | null = null;

function getMasterKey(): Buffer {
  if (cachedMasterKey) return cachedMasterKey;

  const rawKey = process.env.ENCRYPTION_MASTER_KEY;
  if (!rawKey) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('CRITICAL SECURITY ERROR: ENCRYPTION_MASTER_KEY environment variable is missing in production.');
    }
    // Development/Test fallback key
    console.warn('⚠️ Warning: ENCRYPTION_MASTER_KEY not set. Using derived fallback key for development/testing.');
    cachedMasterKey = crypto.createHash('sha256').update('aetherchat-dev-master-secret-fallback').digest();
    return cachedMasterKey;
  }

  // If provided as hex (64 chars) or base64 or plaintext
  let keyBuffer: Buffer;
  if (/^[0-9a-fA-F]{64}$/.test(rawKey)) {
    keyBuffer = Buffer.from(rawKey, 'hex');
  } else {
    keyBuffer = crypto.createHash('sha256').update(rawKey).digest();
  }

  if (keyBuffer.length !== KEY_LENGTH) {
    throw new Error(`ENCRYPTION_MASTER_KEY must be a 256-bit key (got ${keyBuffer.length} bytes).`);
  }

  cachedMasterKey = keyBuffer;
  return cachedMasterKey;
}

export interface EncryptedPayload {
  encryptedData: string;
  iv: string;
  authTag: string;
}

export function encryptApiKey(plaintextKey: string): EncryptedPayload {
  if (!plaintextKey || typeof plaintextKey !== 'string') {
    throw new Error('Invalid plaintext key provided for encryption.');
  }

  const masterKey = getMasterKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, masterKey, iv);

  let encrypted = cipher.update(plaintextKey, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');

  return {
    encryptedData: encrypted,
    iv: iv.toString('hex'),
    authTag,
  };
}

export function decryptApiKey(payload: EncryptedPayload): string {
  if (!payload || !payload.encryptedData || !payload.iv || !payload.authTag) {
    throw new Error('Invalid encrypted payload structure.');
  }

  const masterKey = getMasterKey();
  const iv = Buffer.from(payload.iv, 'hex');
  const authTag = Buffer.from(payload.authTag, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, masterKey, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(payload.encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

export function maskApiKey(apiKey: string): string {
  if (!apiKey || apiKey.length < 8) return '••••••••';
  const visibleTail = apiKey.slice(-4);
  return `••••••••${visibleTail}`;
}
