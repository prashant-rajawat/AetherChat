/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import http from 'http';
import { AddressInfo } from 'net';
import { db, initializeDatabase } from '../../server/src/db/index.js';
import { users, userProviders } from '../../server/src/db/schema.js';
import { eq } from 'drizzle-orm';
import apiRouter from '../../server/src/index.js';
import { encryptApiKey, decryptApiKey, maskApiKey } from '../../server/src/services/encryption.service.js';
import { validateProviderUrl } from '../../server/src/services/ssrf.service.js';

describe('AetherChat BYOK & Encryption Integration Tests', () => {
  let server: http.Server;
  let baseUrl: string;
  let userACookie = '';
  let userBCookie = '';
  let userAId: number;
  let userBId: number;

  beforeAll(async () => {
    process.env.ENCRYPTION_MASTER_KEY = 'test-master-encryption-key-32-bytes-long!';
    initializeDatabase();

    const app = express();
    app.use(express.json());
    app.use('/api', apiRouter);

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    // Register User A
    const emailA = `byok_a_${Date.now()}@aetherchat.internal`;
    const resA = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User A', email: emailA, password: 'Password123!' }),
    });
    const dataA = await resA.json();
    userAId = dataA.user.id;
    userACookie = resA.headers.get('set-cookie')!.split(';')[0];

    // Register User B
    const emailB = `byok_b_${Date.now()}@aetherchat.internal`;
    const resB = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User B', email: emailB, password: 'Password123!' }),
    });
    const dataB = await resB.json();
    userBId = dataB.user.id;
    userBCookie = resB.headers.get('set-cookie')!.split(';')[0];
  });

  afterAll(async () => {
    if (userAId) db.delete(users).where(eq(users.id, userAId)).run();
    if (userBId) db.delete(users).where(eq(users.id, userBId)).run();
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('should correctly encrypt, decrypt, and mask API keys', () => {
    const rawKey = 'sk-or-v1-secretapikeyval1234567890';
    const encrypted = encryptApiKey(rawKey);
    expect(encrypted.encryptedData).toBeTruthy();
    expect(encrypted.iv).toBeTruthy();
    expect(encrypted.authTag).toBeTruthy();

    const decrypted = decryptApiKey(encrypted);
    expect(decrypted).toBe(rawKey);

    const masked = maskApiKey(rawKey);
    expect(masked).toBe('••••••••7890');
  });

  it('should protect custom provider URLs against SSRF', async () => {
    const localhostCheck = await validateProviderUrl('http://127.0.0.1:11434/v1');
    expect(localhostCheck.valid).toBe(false);

    const metadataCheck = await validateProviderUrl('http://169.254.169.254/latest/meta-data');
    expect(metadataCheck.valid).toBe(false);

    const privateCheck = await validateProviderUrl('http://10.0.0.1/v1');
    expect(privateCheck.valid).toBe(false);

    const validCheck = await validateProviderUrl('https://openrouter.ai/api/v1');
    expect(validCheck.valid).toBe(true);
  });

  it('should retrieve provider catalog via GET /api/providers/catalog', async () => {
    const res = await fetch(`${baseUrl}/api/providers/catalog`);
    expect(res.ok).toBe(true);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(Array.isArray(data.catalog)).toBe(true);
    expect(data.catalog.some((c: any) => c.providerId === 'openrouter')).toBe(true);
    expect(data.catalog.some((c: any) => c.providerId === 'groq')).toBe(true);
  });

  it('should allow user A to save, list, and delete provider credentials with isolation', async () => {
    // Save provider for User A
    const saveRes = await fetch(`${baseUrl}/api/providers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userACookie },
      body: JSON.stringify({
        providerId: 'openrouter',
        apiKey: 'sk-or-v1-testuserakey123456',
        defaultModel: 'anthropic/claude-3.5-sonnet',
        isFallbackEnabled: true,
      }),
    });
    expect(saveRes.status).toBe(201);

    // List providers for User A -> should show masked key, never plaintext
    const listResA = await fetch(`${baseUrl}/api/providers`, {
      headers: { Cookie: userACookie },
    });
    expect(listResA.ok).toBe(true);
    const listDataA = await listResA.json();
    expect(listDataA.providers).toHaveLength(1);
    expect(listDataA.providers[0].providerId).toBe('openrouter');
    expect(listDataA.providers[0].apiKeyMasked).toBe('••••••••3456');
    expect(JSON.stringify(listDataA)).not.toContain('testuserakey');

    const providerConnId = listDataA.providers[0].id;

    // User B attempts to delete User A's provider -> should return 404 / forbidden
    const deleteResB = await fetch(`${baseUrl}/api/providers/${providerConnId}`, {
      method: 'DELETE',
      headers: { Cookie: userBCookie },
    });
    expect(deleteResB.status).toBe(404);

    // User A deletes their provider
    const deleteResA = await fetch(`${baseUrl}/api/providers/${providerConnId}`, {
      method: 'DELETE',
      headers: { Cookie: userACookie },
    });
    expect(deleteResA.status).toBe(200);

    const listResA2 = await fetch(`${baseUrl}/api/providers`, {
      headers: { Cookie: userACookie },
    });
    expect((await listResA2.json()).providers).toHaveLength(0);
  });
});
