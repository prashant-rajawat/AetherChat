/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { db } from '../db/index.js';
import { conversations, messages, feedback } from '../db/schema.js';
import { eq, and, asc } from 'drizzle-orm';

export interface ChatMessageContext {
  role: 'user' | 'model';
  content: string;
}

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
    .orderBy(asc(messages.createdAt), asc(messages.id))
    .all()
    .filter((m) => m.role === 'user' || m.role === 'model');

  // Return last N messages for context window efficiency
  return history.slice(-limit).map((m) => ({
    role: m.role as 'user' | 'model',
    content: m.content,
  }));
}

export function saveMessage(
  conversationId: number,
  role: 'user' | 'model' | 'system',
  content: string,
  provider?: string,
  model?: string
): number {
  const insert = db.insert(messages).values({
    conversationId,
    role,
    content,
    provider: provider || null,
    model: model || null,
  }).run();

  // Update conversation updated_at
  db.update(conversations)
    .set({ updatedAt: new Date().toISOString() })
    .where(eq(conversations.id, conversationId))
    .run();

  return Number(insert.lastInsertRowid);
}

export function deleteTrailingModelMessages(conversationId: number, targetMessageId?: number): void {
  const allMsgs = db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt), asc(messages.id))
    .all();

  if (allMsgs.length === 0) return;

  if (targetMessageId) {
    const targetIdx = allMsgs.findIndex((m) => m.id === targetMessageId);
    if (targetIdx !== -1) {
      // Remove the target model message and anything after it so regeneration replaces it cleanly
      const idsToDelete = allMsgs.slice(targetIdx).map((m) => m.id);
      for (const id of idsToDelete) {
        db.delete(messages).where(eq(messages.id, id)).run();
      }
      return;
    }
  }

  // Otherwise delete only trailing model messages
  for (let i = allMsgs.length - 1; i >= 0; i--) {
    if (allMsgs[i].role === 'model') {
      db.delete(messages).where(eq(messages.id, allMsgs[i].id)).run();
    } else {
      break;
    }
  }
}

export function getConversationFeedbackMap(userId: number, conversationId: number): Map<number, number> {
  const convMessages = db
    .select({ id: messages.id })
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .all();

  const msgIdSet = new Set(convMessages.map((m) => m.id));
  const userFeedback = db
    .select()
    .from(feedback)
    .where(eq(feedback.userId, userId))
    .orderBy(asc(feedback.id))
    .all();

  const map = new Map<number, number>();
  for (const fb of userFeedback) {
    if (msgIdSet.has(fb.messageId)) {
      map.set(fb.messageId, fb.rating);
    }
  }
  return map;
}

export function createNewConversation(userId: number, title: string, aiModel = 'gemini-3.8-flash'): number {
  const insert = db.insert(conversations).values({
    userId,
    title,
    aiModel,
  }).run();
  return Number(insert.lastInsertRowid);
}
