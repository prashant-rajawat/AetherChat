/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { db } from '../db/index.js';
import { conversations, messages, feedback, attachments } from '../db/schema.js';
import { eq, and, asc, inArray } from 'drizzle-orm';
import { AIAttachmentPayload } from './ai/aiProvider.types.js';
import {
  readAttachmentBuffer,
  sanitizeAttachmentForClient,
} from './attachmentStorage.service.js';

export interface ChatMessageContext {
  role: 'user' | 'model';
  content: string;
  attachments?: AIAttachmentPayload[];
}

export function verifyConversationOwnership(conversationId: number, userId: number): boolean {
  const conv = db
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .get();
  return !!conv;
}

export function verifyAndLoadOwnedAttachments(
  userId: number,
  attachmentIds: number[],
  conversationId?: number | null
) {
  if (!attachmentIds || attachmentIds.length === 0) {
    return [];
  }
  const uniqueIds = Array.from(new Set(attachmentIds));
  const rows = db
    .select()
    .from(attachments)
    .where(inArray(attachments.id, uniqueIds))
    .all();

  if (rows.length !== uniqueIds.length) {
    throw new Error('One or more attached files could not be found.');
  }

  for (const row of rows) {
    if (row.userId !== userId) {
      throw new Error('Forbidden: Access denied to one or more attachments.');
    }
    if (row.messageId !== null) {
      throw new Error(`Attachment "${row.originalFilename}" is already attached to another message.`);
    }
    if (row.conversationId !== null && conversationId && row.conversationId !== conversationId) {
      throw new Error(`Attachment "${row.originalFilename}" belongs to another conversation.`);
    }
  }

  return rows;
}

export function linkAttachmentsToMessage(
  userId: number,
  conversationId: number,
  messageId: number,
  attachmentIds: number[]
) {
  if (!attachmentIds || attachmentIds.length === 0) return [];
  const uniqueIds = Array.from(new Set(attachmentIds));

  db.update(attachments)
    .set({ conversationId, messageId })
    .where(and(eq(attachments.userId, userId), inArray(attachments.id, uniqueIds)))
    .run();

  const updated = db
    .select()
    .from(attachments)
    .where(and(eq(attachments.userId, userId), eq(attachments.messageId, messageId)))
    .all();

  return updated.map(sanitizeAttachmentForClient);
}

export function getConversationAttachmentsMap(conversationId: number) {
  const rows = db
    .select()
    .from(attachments)
    .where(eq(attachments.conversationId, conversationId))
    .orderBy(asc(attachments.id))
    .all();

  const map = new Map<number, ReturnType<typeof sanitizeAttachmentForClient>[]>();
  for (const row of rows) {
    if (!row.messageId) continue;
    const list = map.get(row.messageId) || [];
    list.push(sanitizeAttachmentForClient(row));
    map.set(row.messageId, list);
  }
  return map;
}

export function getConversationMessagesForContext(conversationId: number, limit = 20): ChatMessageContext[] {
  const history = db
    .select({
      id: messages.id,
      role: messages.role,
      content: messages.content,
    })
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt), asc(messages.id))
    .all()
    .filter((m) => m.role === 'user' || m.role === 'model');

  const recent = history.slice(-limit);
  const allConvAttachments = db
    .select()
    .from(attachments)
    .where(eq(attachments.conversationId, conversationId))
    .orderBy(asc(attachments.id))
    .all();

  const byMsgId = new Map<number, typeof allConvAttachments>();
  for (const att of allConvAttachments) {
    if (!att.messageId) continue;
    const arr = byMsgId.get(att.messageId) || [];
    arr.push(att);
    byMsgId.set(att.messageId, arr);
  }

  // Only include binary base64 image bytes for up to the 3 most recent user messages with images
  const recentImageMsgIds = new Set(
    recent
      .filter((m) => (byMsgId.get(m.id) || []).some((a) => a.mimeType.startsWith('image/')))
      .slice(-3)
      .map((m) => m.id)
  );

  return recent.map((m) => {
    const rawAtts = byMsgId.get(m.id) || [];
    if (rawAtts.length === 0) {
      return {
        role: m.role as 'user' | 'model',
        content: m.content,
      };
    }

    const aiAttachments: AIAttachmentPayload[] = rawAtts.map((att) => {
      const isImage = att.mimeType.startsWith('image/');
      let imageBase64: string | undefined;
      if (isImage && recentImageMsgIds.has(m.id)) {
        const buf = readAttachmentBuffer(att.storageKey);
        if (buf) {
          imageBase64 = buf.toString('base64');
        }
      }
      return {
        id: att.id,
        originalFilename: att.originalFilename,
        mimeType: att.mimeType,
        fileSize: att.fileSize,
        kind: isImage ? 'image' : 'document',
        processingStatus: att.processingStatus,
        extractedText: att.extractedText || undefined,
        extractionError: att.extractionError || undefined,
        imageBase64,
      };
    });

    return {
      role: m.role as 'user' | 'model',
      content: m.content,
      attachments: aiAttachments,
    };
  });
}

export function saveMessage(
  conversationId: number,
  role: 'user' | 'model' | 'system',
  content: string,
  provider?: string,
  model?: string
): number {
  const insert = db
    .insert(messages)
    .values({
      conversationId,
      role,
      content,
      provider: provider || null,
      model: model || null,
    })
    .run();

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
      const idsToDelete = allMsgs.slice(targetIdx).map((m) => m.id);
      for (const id of idsToDelete) {
        db.delete(messages).where(eq(messages.id, id)).run();
      }
      return;
    }
  }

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
  const insert = db
    .insert(conversations)
    .values({
      userId,
      title,
      aiModel,
    })
    .run();
  return Number(insert.lastInsertRowid);
}
