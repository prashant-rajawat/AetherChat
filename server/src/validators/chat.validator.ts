/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { z } from 'zod';

export const sendMessageSchema = z.object({
  conversationId: z.number().optional().nullable(),
  content: z.string().min(1, 'Message content cannot be empty').max(30000, 'Message is too long'),
  aiModel: z.string().default('gemini-3.8-flash'),
  mode: z.enum(['search', 'research']).optional(),
});

export const regenerateMessageSchema = z.object({
  conversationId: z.number(),
  aiModel: z.string().default('gemini-3.8-flash'),
  targetMessageId: z.number().optional(),
  mode: z.enum(['search', 'research']).optional(),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type RegenerateMessageInput = z.infer<typeof regenerateMessageSchema>;
