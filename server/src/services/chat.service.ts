/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { db } from '../db/index.js';
import { conversations, messages } from '../db/schema.js';
import { eq, and, asc, desc } from 'drizzle-orm';
import { ChatMessageContext } from './gemini.service.js';

export function verifyConversationOwnership(conversationId: number, userId: number): boolean {
  const conv = db
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .get();
  return !!conv;
}

export function getConversationMessagesForContext(conversationId: number, limit = 20): ChatMessageContext[] {
  const history = db
    .select({
      role: messages.role,
      content: messages.content,
    })
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt))
    .all()
    .filter((m) => m.role === 'user' || m.role === 'model');

  // Return last N messages for context window efficiency
  return history.slice(-limit).map((m) => ({
    role: m.role as 'user' | 'model',
    content: m.content,
  }));
}

export function saveMessage(conversationId: number, role: 'user' | 'model' | 'system', content: string): number {
  const insert = db.insert(messages).values({
    conversationId,
    role,
    content,
  }).run();

  // Update conversation updated_at
  db.update(conversations)
    .set({ updatedAt: new Date().toISOString() })
    .where(eq(conversations.id, conversationId))
    .run();

  return Number(insert.lastInsertRowid);
}

export function createNewConversation(userId: number, title: string, aiModel = 'gemini-3.8-flash'): number {
  const insert = db.insert(conversations).values({
    userId,
    title,
    aiModel,
  }).run();
  return Number(insert.lastInsertRowid);
}
