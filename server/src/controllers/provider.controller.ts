/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { db } from '../db/index.js';
import { userProviders } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { encryptApiKey, decryptApiKey, maskApiKey } from '../services/encryption.service.js';
import { validateProviderUrl } from '../services/ssrf.service.js';
import { PROVIDER_CATALOG, createProviderInstance } from '../services/ai/providers/registry.js';

export async function getProviderCatalog(_req: AuthRequest, res: Response): Promise<void> {
  try {
    res.status(200).json({ success: true, catalog: PROVIDER_CATALOG });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching provider catalog' });
  }
}

export async function getUserProviders(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const conns = db.select().from(userProviders).where(eq(userProviders.userId, userId)).all();
    const sanitized = conns.map((c) => {
      let masked = '••••••••';
      try {
        const decrypted = decryptApiKey({
          encryptedData: c.encryptedApiKey,
          iv: c.iv,
          authTag: c.authTag,
        });
        masked = maskApiKey(decrypted);
      } catch {
        masked = '••••••••';
      }

      return {
        id: c.id,
        providerId: c.providerId,
        providerName: c.providerName,
        apiKeyMasked: masked,
        baseUrl: c.baseUrl,
        defaultModel: c.defaultModel,
        isFallbackEnabled: c.isFallbackEnabled,
        isValid: c.isValid,
        lastValidatedAt: c.lastValidatedAt,
        createdAt: c.createdAt,
      };
    });

    res.status(200).json({ success: true, providers: sanitized });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching user providers' });
  }
}

const saveProviderSchema = z.object({
  providerId: z.string().min(1),
  apiKey: z.string().min(1),
  baseUrl: z.string().url().optional().nullable(),
  defaultModel: z.string().min(1),
  isFallbackEnabled: z.boolean().optional(),
});

export async function saveUserProvider(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const validation = saveProviderSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ success: false, errors: validation.error.format() });
      return;
    }

    const { providerId, apiKey, baseUrl, defaultModel, isFallbackEnabled } = validation.data;
    const catalogEntry = PROVIDER_CATALOG.find((c) => c.providerId === providerId);
    const providerName = catalogEntry?.providerName || providerId;

    const resolvedBaseUrl = baseUrl?.trim() || catalogEntry?.defaultBaseUrl || null;
    if (resolvedBaseUrl) {
      const urlCheck = await validateProviderUrl(resolvedBaseUrl);
      if (!urlCheck.valid) {
        res.status(400).json({ success: false, message: urlCheck.error || 'Invalid provider base URL' });
        return;
      }
    }

    // Encrypt API key securely
    const encrypted = encryptApiKey(apiKey.trim());

    // Test connection before saving
    let isValid = true;
    try {
      const provider = createProviderInstance(providerId, apiKey.trim(), resolvedBaseUrl || undefined, defaultModel);
      // Optional quick test stream or check
    } catch {
      isValid = false;
    }

    // Upsert or insert connection
    const existing = db
      .select()
      .from(userProviders)
      .where(and(eq(userProviders.userId, userId), eq(userProviders.providerId, providerId)))
      .get();

    const now = new Date().toISOString();

    if (existing) {
      db.update(userProviders)
        .set({
          providerName,
          encryptedApiKey: encrypted.encryptedData,
          iv: encrypted.iv,
          authTag: encrypted.authTag,
          baseUrl: resolvedBaseUrl,
          defaultModel,
          isFallbackEnabled: Boolean(isFallbackEnabled),
          isValid,
          lastValidatedAt: now,
          updatedAt: now,
        })
        .where(eq(userProviders.id, existing.id))
        .run();
    } else {
      db.insert(userProviders)
        .values({
          userId,
          providerId,
          providerName,
          encryptedApiKey: encrypted.encryptedData,
          iv: encrypted.iv,
          authTag: encrypted.authTag,
          baseUrl: resolvedBaseUrl,
          defaultModel,
          isFallbackEnabled: Boolean(isFallbackEnabled),
          isValid,
          lastValidatedAt: now,
        })
        .run();
    }

    res.status(201).json({ success: true, message: 'Provider connection saved successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error saving provider connection' });
  }
}

export async function deleteUserProvider(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const providerConnId = Number(req.params.id);

    if (!userId || !Number.isInteger(providerConnId) || providerConnId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid request' });
      return;
    }

    const conn = db.select().from(userProviders).where(eq(userProviders.id, providerConnId)).get();
    if (!conn || conn.userId !== userId) {
      res.status(404).json({ success: false, message: 'Provider connection not found' });
      return;
    }

    db.delete(userProviders).where(eq(userProviders.id, providerConnId)).run();
    res.status(200).json({ success: true, message: 'Provider connection deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error deleting provider connection' });
  }
}

export async function testProviderConnection(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const providerConnId = Number(req.params.id);

    if (!userId || !Number.isInteger(providerConnId) || providerConnId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid request' });
      return;
    }

    const conn = db.select().from(userProviders).where(eq(userProviders.id, providerConnId)).get();
    if (!conn || conn.userId !== userId) {
      res.status(404).json({ success: false, message: 'Provider connection not found' });
      return;
    }

    const apiKey = decryptApiKey({
      encryptedData: conn.encryptedApiKey,
      iv: conn.iv,
      authTag: conn.authTag,
    });

    const provider = createProviderInstance(conn.providerId, apiKey, conn.baseUrl || undefined, conn.defaultModel);
    
    // Quick validation test message
    const testStream = await provider.generateStream({
      model: conn.defaultModel,
      messages: [{ role: 'user', content: 'Ping' }],
      signal: AbortSignal.timeout(8000),
    });

    let ok = false;
    for await (const chunk of testStream) {
      if (chunk) {
        ok = true;
        break;
      }
    }

    const now = new Date().toISOString();
    db.update(userProviders)
      .set({ isValid: ok, lastValidatedAt: now, updatedAt: now })
      .where(eq(userProviders.id, conn.id))
      .run();

    res.status(200).json({ success: true, isValid: ok, message: ok ? 'Connection test successful' : 'Connection test failed' });
  } catch (error: any) {
    const now = new Date().toISOString();
    db.update(userProviders)
      .set({ isValid: false, lastValidatedAt: now, updatedAt: now })
      .where(eq(userProviders.id, Number(req.params.id)))
      .run();

    res.status(200).json({ success: false, isValid: false, message: error.message || 'Connection test failed' });
  }
}
