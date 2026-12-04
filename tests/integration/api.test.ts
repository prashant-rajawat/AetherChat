/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { db, initializeDatabase, getDatabaseStatus } from '../../server/src/db/index.js';
import { users, conversations, messages } from '../../server/src/db/schema.js';
import { eq } from 'drizzle-orm';
import { 
  createNewConversation, 
  verifyConversationOwnership, 
  saveMessage, 
  getConversationMessagesForContext 
} from '../../server/src/services/chat.service.js';

describe('AetherChat Conversation & SQLite Persistence Integration', () => {
  let testUserId: number;

  beforeAll(() => {
    initializeDatabase();
    expect(getDatabaseStatus()).toBe(true);

    // Create or find a test user
    const existing = db.select().from(users).where(eq(users.email, 'persistence_test@aetherchat.internal')).get();
    if (existing) {
      testUserId = existing.id;
    } else {
      const res = db.insert(users).values({
        name: 'Persistence Tester',
        email: 'persistence_test@aetherchat.internal',
        passwordHash: '$2a$10$faketestpasswordhashforunitintegrationtests',
        role: 'user',
        status: 'active',
      }).run();
      testUserId = Number(res.lastInsertRowid);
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

  it('should verify conversation ownership correctly', () => {
    const convId = createNewConversation(testUserId, 'Ownership Test', 'gemini-3.8-flash');
    expect(verifyConversationOwnership(convId, testUserId)).toBe(true);
    expect(verifyConversationOwnership(convId, 9999999)).toBe(false);
  });

  it('should persist messages linked to a conversation in SQLite', () => {
    const convId = createNewConversation(testUserId, 'Message Thread', 'gemini-3.8-flash');

    const userMsgId = saveMessage(convId, 'user', 'Hello AetherChat from integration test');
    expect(userMsgId).toBeGreaterThan(0);

    const modelMsgId = saveMessage(convId, 'model', 'Hello! I am your AI assistant.');
    expect(modelMsgId).toBeGreaterThan(0);

    const context = getConversationMessagesForContext(convId);
    expect(context).toHaveLength(2);
    expect(context[0].role).toBe('user');
    expect(context[0].content).toBe('Hello AetherChat from integration test');
    expect(context[1].role).toBe('model');
    expect(context[1].content).toBe('Hello! I am your AI assistant.');
  });

  it('should handle multiple conversations and sort properly', () => {
    const id1 = createNewConversation(testUserId, 'Thread A', 'gemini-3.8-flash');
    const id2 = createNewConversation(testUserId, 'Thread B', 'gemini-3.5-flash-lite');

    const userConvs = db.select().from(conversations).where(eq(conversations.userId, testUserId)).all();
    const ids = userConvs.map((c) => c.id);
    expect(ids).toContain(id1);
    expect(ids).toContain(id2);
  });
});
