/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import express from 'express';
import http from 'http';
import { AddressInfo } from 'net';
import { db, initializeDatabase, getDatabaseStatus } from '../../server/src/db/index.js';
import { users, conversations, messages, feedback } from '../../server/src/db/schema.js';
import { eq } from 'drizzle-orm';
import apiRouter from '../../server/src/index.js';
import * as aiManager from '../../server/src/services/ai/aiProvider.manager.js';
import {
  createNewConversation,
  verifyConversationOwnership,
  saveMessage,
  getConversationMessagesForContext,
  deleteTrailingModelMessages,
} from '../../server/src/services/chat.service.js';

describe('AetherChat Conversation, Auth & SQLite API Integration', () => {
  let testUserId: number;
  let server: http.Server;
  let baseUrl: string;
  let authCookie = '';
  let e2eUserId: number | null = null;

  beforeAll(async () => {
    initializeDatabase();
    expect(getDatabaseStatus()).toBe(true);

    const existing = db.select().from(users).where(eq(users.email, 'persistence_test@aetherchat.internal')).get();
    if (existing) {
      testUserId = existing.id;
    } else {
      const res = db
        .insert(users)
        .values({
          name: 'Persistence Tester',
          email: 'persistence_test@aetherchat.internal',
          passwordHash: '$2a$10$faketestpasswordhashforunitintegrationtests',
          role: 'user',
          status: 'active',
        })
        .run();
      testUserId = Number(res.lastInsertRowid);
    }

    // Boot Express API test server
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

    // Register a fresh test user via real HTTP /api/auth/signup endpoint
    const uniqueEmail = `e2e_${Date.now()}@aetherchat.internal`;
    const regRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'API Integration User',
        email: uniqueEmail,
        password: 'TestPassword123!',
      }),
    });
    expect(regRes.ok).toBe(true);
    const regData = await regRes.json();
    e2eUserId = regData.user?.id ?? null;
    const setCookieHeader = regRes.headers.get('set-cookie');
    expect(setCookieHeader).toBeTruthy();
    authCookie = setCookieHeader!.split(';')[0];
  });

  afterAll(async () => {
    if (e2eUserId) {
      db.delete(users).where(eq(users.id, e2eUserId)).run();
    }
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('should create and persist a new conversation in SQLite', () => {
    const title = 'Integration Test Thread';
    const model = 'gemini-3.8-flash';
    const convId = createNewConversation(testUserId, title, model);

    expect(convId).toBeGreaterThan(0);

    const saved = db.select().from(conversations).where(eq(conversations.id, convId)).get();
    expect(saved).toBeDefined();
    expect(saved?.title).toBe(title);
    expect(saved?.aiModel).toBe(model);
    expect(saved?.userId).toBe(testUserId);
    expect(saved?.isArchived).toBe(false);
    expect(saved?.isPinned).toBe(false);
  });

  it('should verify conversation ownership and deleteTrailingModelMessages without duplicating user messages', () => {
    const convId = createNewConversation(testUserId, 'Regenerate Test', 'gemini-3.8-flash');
    expect(verifyConversationOwnership(convId, testUserId)).toBe(true);
    expect(verifyConversationOwnership(convId, 9999999)).toBe(false);

    saveMessage(convId, 'user', 'First question');
    const firstAnsId = saveMessage(convId, 'model', 'First answer', 'Gemini', 'gemini-3.8-flash');
    expect(firstAnsId).toBeGreaterThan(0);

    deleteTrailingModelMessages(convId);
    const remaining = getConversationMessagesForContext(convId);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].role).toBe('user');
    expect(remaining[0].content).toBe('First question');
  });

  it('should perform full HTTP CRUD lifecycle: create -> pin -> rename -> archive -> feedback -> delete', async () => {
    // 1. Create thread
    const createRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ title: 'HTTP Thread', aiModel: 'openai/gpt-oss-120b' }),
    });
    expect(createRes.status).toBe(201);
    const createData = await createRes.json();
    const convId = createData.conversation.id;
    expect(createData.conversation.title).toBe('HTTP Thread');

    // 2. Pin & Rename thread
    const patchRes = await fetch(`${baseUrl}/api/chat/${convId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ title: 'Pinned Renamed Thread', isPinned: true }),
    });
    expect(patchRes.status).toBe(200);
    const patchData = await patchRes.json();
    expect(patchData.conversation.title).toBe('Pinned Renamed Thread');
    expect(patchData.conversation.isPinned).toBe(true);

    // 3. Archive & Unarchive thread
    const archRes = await fetch(`${baseUrl}/api/chat/${convId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ isArchived: true }),
    });
    expect(archRes.status).toBe(200);
    expect((await archRes.json()).conversation.isArchived).toBe(true);

    // 4. Persist message + submit feedback + confirm GET /messages includes feedbackRating
    const assistantMsgId = saveMessage(convId, 'model', 'Saved response', 'Groq', 'openai/gpt-oss-120b');
    const fbRes = await fetch(`${baseUrl}/api/chat/messages/${assistantMsgId}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ rating: 1 }),
    });
    expect(fbRes.status).toBe(201);

    const msgsRes = await fetch(`${baseUrl}/api/chat/conversations/${convId}/messages`, {
      headers: { Cookie: authCookie },
    });
    expect(msgsRes.status).toBe(200);
    const msgsData = await msgsRes.json();
    expect(msgsData.messages[0].feedbackRating).toBe(1);
    expect(msgsData.messages[0].provider).toBe('Groq');

    // 5. Delete thread and verify gone
    const delRes = await fetch(`${baseUrl}/api/chat/${convId}`, {
      method: 'DELETE',
      headers: { Cookie: authCookie },
    });
    expect(delRes.status).toBe(200);
    const listRes = await fetch(`${baseUrl}/api/chat`, { headers: { Cookie: authCookie } });
    const listData = await listRes.json();
    expect(listData.conversations.some((c: any) => c.id === convId)).toBe(false);
  });

  it('should stream SSE response via /api/chat/send, search threads, and regenerate without duplicating user messages', async () => {
    let callCount = 0;
    const managerSpy = vi.spyOn(aiManager, 'generateMultiProviderStream').mockImplementation(async ({ model }) => {
      callCount += 1;
      const text = callCount === 1 ? 'First streamed answer.' : 'Regenerated streamed answer.';
      return {
        providerName: 'Groq',
        modelUsed: model,
        stream: (async function* () {
          yield text.slice(0, 6);
          yield text.slice(6);
        })(),
      };
    });

    // 1. Send message with null conversationId -> creates titled thread & streams SSE
    const sseRes = await fetch(`${baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({
        conversationId: null,
        content: 'Explain SSE streaming briefly',
        aiModel: 'openai/gpt-oss-120b',
        mode: 'search',
      }),
    });

    expect(sseRes.status).toBe(200);
    expect(sseRes.headers.get('content-type')).toContain('text/event-stream');
    const rawSse = await sseRes.text();
    expect(rawSse).toContain('event: start');
    expect(rawSse).toContain('event: chunk');
    expect(rawSse).toContain('event: complete');
    expect(rawSse).toContain('First streamed answer.');

    // Extract conversationId from start payload
    const startMatch = rawSse.match(/event: start\ndata: (.+)\n/);
    expect(startMatch).toBeTruthy();
    const startPayload = JSON.parse(startMatch![1]);
    const createdConvId = startPayload.conversationId;
    expect(createdConvId).toBeGreaterThan(0);

    // 2. Verify search endpoint finds it
    const searchRes = await fetch(`${baseUrl}/api/chat?search=Explain`, {
      headers: { Cookie: authCookie },
    });
    const searchData = await searchRes.json();
    expect(searchData.conversations.some((c: any) => c.id === createdConvId)).toBe(true);

    // 3. Regenerate on same thread -> user message must NOT be duplicated
    const regenRes = await fetch(`${baseUrl}/api/chat/regenerate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({
        conversationId: createdConvId,
        aiModel: 'openai/gpt-oss-120b',
        mode: 'research',
      }),
    });
    expect(regenRes.status).toBe(200);
    const regenSse = await regenRes.text();
    expect(regenSse).toContain('Regenerated streamed answer.');

    const msgsRes = await fetch(`${baseUrl}/api/chat/conversations/${createdConvId}/messages`, {
      headers: { Cookie: authCookie },
    });
    const msgsData = await msgsRes.json();
    const userMsgs = msgsData.messages.filter((m: any) => m.role === 'user');
    const modelMsgs = msgsData.messages.filter((m: any) => m.role === 'model');
    expect(userMsgs).toHaveLength(1);
    expect(modelMsgs).toHaveLength(1);
    expect(modelMsgs[0].content).toBe('Regenerated streamed answer.');

    // Cleanup test conversation
    await fetch(`${baseUrl}/api/chat/${createdConvId}`, {
      method: 'DELETE',
      headers: { Cookie: authCookie },
    });
    managerSpy.mockRestore();
  });

  it('should emit SSE status events on failover and persist actual model while preserving conversation selected aiModel', async () => {
    const managerSpy = vi.spyOn(aiManager, 'generateMultiProviderStream').mockImplementation(async ({ model, onStatus }) => {
      onStatus?.({
        state: 'connecting',
        provider: 'Gemini',
        model,
        requestedModel: model,
        isFallback: false,
      });
      onStatus?.({
        state: 'switching',
        provider: 'Gemini (Fallback)',
        model: 'gemini-3.5-flash-lite',
        requestedModel: model,
        isFallback: true,
        reason: '503 Unavailable',
      });
      return {
        providerName: 'Gemini (Fallback)',
        modelUsed: 'gemini-3.5-flash-lite',
        requestedModel: model,
        isFallback: true,
        stream: (async function* () {
          yield 'Fallback reply';
        })(),
      };
    });

    const sseRes = await fetch(`${baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({
        conversationId: null,
        content: 'Check failover metadata',
        aiModel: 'gemini-3.8-flash',
        mode: 'search',
      }),
    });

    expect(sseRes.status).toBe(200);
    const rawSse = await sseRes.text();
    expect(rawSse).toContain('event: status');
    expect(rawSse).toContain('"state":"switching"');
    expect(rawSse).toContain('"state":"fallback"');
    expect(rawSse).toContain('"model":"gemini-3.5-flash-lite"');
    expect(rawSse).toContain('"requestedModel":"gemini-3.8-flash"');

    const startMatch = rawSse.match(/event: start\ndata: (.+)\n/);
    const convId = JSON.parse(startMatch![1]).conversationId;

    // Conversation keeps user's original selected model (gemini-3.8-flash)
    const convRow = db.select().from(conversations).where(eq(conversations.id, convId)).get();
    expect(convRow?.aiModel).toBe('gemini-3.8-flash');

    // Persisted assistant message records the actual fallback provider and model
    const msgsRes = await fetch(`${baseUrl}/api/chat/conversations/${convId}/messages`, {
      headers: { Cookie: authCookie },
    });
    const msgsData = await msgsRes.json();
    const modelMsg = msgsData.messages.find((m: any) => m.role === 'model');
    expect(modelMsg.provider).toBe('Gemini (Fallback)');
    expect(modelMsg.model).toBe('gemini-3.5-flash-lite');

    await fetch(`${baseUrl}/api/chat/${convId}`, {
      method: 'DELETE',
      headers: { Cookie: authCookie },
    });
    managerSpy.mockRestore();
  });

  it('should clear messages while preserving thread, reject invalid IDs/ratings, and enforce cross-origin guard', async () => {
    // Invalid ID check
    const badIdRes = await fetch(`${baseUrl}/api/chat/not-a-number/messages`, {
      method: 'DELETE',
      headers: { Cookie: authCookie },
    });
    expect(badIdRes.status).toBe(400);

    // Cross-origin mutating request guard
    const evilOriginRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie,
        Origin: 'https://evil.example',
      },
      body: JSON.stringify({ title: 'Blocked' }),
    });
    expect(evilOriginRes.status).toBe(403);

    // Create thread + save message + verify invalid feedback rating fails with 400
    const createRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ title: 'Clear History Thread' }),
    });
    const convId = (await createRes.json()).conversation.id;
    const msgId = saveMessage(convId, 'model', 'Temporary message', 'Gemini', 'gemini-3.8-flash');

    const badFb = await fetch(`${baseUrl}/api/chat/messages/${msgId}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ rating: 5 }),
    });
    expect(badFb.status).toBe(400);

    // Clear messages preserves conversation row but empties messages
    const clearRes = await fetch(`${baseUrl}/api/chat/${convId}/messages`, {
      method: 'DELETE',
      headers: { Cookie: authCookie },
    });
    expect(clearRes.status).toBe(200);

    const msgsRes = await fetch(`${baseUrl}/api/chat/conversations/${convId}/messages`, {
      headers: { Cookie: authCookie },
    });
    expect((await msgsRes.json()).messages).toHaveLength(0);

    const listRes = await fetch(`${baseUrl}/api/chat`, { headers: { Cookie: authCookie } });
    expect((await listRes.json()).conversations.some((c: any) => c.id === convId)).toBe(true);

    // Cleanup
    await fetch(`${baseUrl}/api/chat/${convId}`, {
      method: 'DELETE',
      headers: { Cookie: authCookie },
    });
  });

  it('should persist user profile, password change, preferences, and enforce admin RBAC + suspension session revocation', async () => {
    // 1. Update preferences & profile password on a dedicated disposable user
    const targetEmail = `rbac_${Date.now()}@aetherchat.internal`;
    const signupRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Target User',
        email: targetEmail,
        password: 'InitialPass123',
      }),
    });
    expect(signupRes.status).toBe(201);
    const targetData = await signupRes.json();
    const targetUserId = targetData.user.id;
    let targetCookie = signupRes.headers.get('set-cookie')!.split(';')[0];

    // Standard user blocked from admin stats
    const nonAdminRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Cookie: targetCookie },
    });
    expect(nonAdminRes.status).toBe(403);

    // Update preferences
    const prefsRes = await fetch(`${baseUrl}/api/users/preferences`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: targetCookie },
      body: JSON.stringify({
        theme: 'light',
        defaultModel: 'openai/gpt-oss-120b',
        systemInstructions: 'Keep answers brief.',
      }),
    });
    expect(prefsRes.status).toBe(200);
    const prefsData = await prefsRes.json();
    expect(prefsData.preferences.defaultModel).toBe('openai/gpt-oss-120b');

    // Change password via /api/users/profile
    const passRes = await fetch(`${baseUrl}/api/users/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: targetCookie },
      body: JSON.stringify({
        name: 'Updated Target User',
        currentPassword: 'InitialPass123',
        newPassword: 'RotatedPass456',
      }),
    });
    expect(passRes.status).toBe(200);

    // Verify old password fails & new password logs in
    const oldLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: targetEmail, password: 'InitialPass123' }),
    });
    expect(oldLoginRes.status).toBe(401);

    const newLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: targetEmail, password: 'RotatedPass456' }),
    });
    expect(newLoginRes.status).toBe(200);
    targetCookie = newLoginRes.headers.get('set-cookie')!.split(';')[0];

    // 2. Promote a separate disposable admin and test suspension + session revocation
    const adminEmail = `admin_${Date.now()}@aetherchat.internal`;
    const adminSignup = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Admin Tester',
        email: adminEmail,
        password: 'AdminPassword123',
      }),
    });
    const adminId = (await adminSignup.json()).user.id;
    const adminCookie = adminSignup.headers.get('set-cookie')!.split(';')[0];
    db.update(users).set({ role: 'admin' }).where(eq(users.id, adminId)).run();

    // Admin cannot suspend self
    const selfSuspendRes = await fetch(`${baseUrl}/api/admin/users/${adminId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ status: 'suspended' }),
    });
    expect(selfSuspendRes.status).toBe(400);

    // Suspend target user -> revokes active session and blocks login & API access
    const suspendRes = await fetch(`${baseUrl}/api/admin/users/${targetUserId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ status: 'suspended' }),
    });
    expect(suspendRes.status).toBe(200);

    const suspendedMeRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: targetCookie },
    });
    expect([401, 403]).toContain(suspendedMeRes.status);

    const suspendedLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: targetEmail, password: 'RotatedPass456' }),
    });
    expect(suspendedLoginRes.status).toBe(403);

    // Cleanup temporary test users
    db.delete(users).where(eq(users.id, targetUserId)).run();
    db.delete(users).where(eq(users.id, adminId)).run();
  });
});

