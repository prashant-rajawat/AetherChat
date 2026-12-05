/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { z } from 'zod';

export const sendMessageSchema = z
  .object({
    conversationId: z.number().optional().nullable(),
    content: z.string().max(30000, 'Message is too long').default(''),
    aiModel: z.string().default('gemini-3.8-flash'),
    mode: z.enum(['search', 'research']).optional(),
    attachmentIds: z.array(z.number().int().positive()).max(5, 'Maximum 5 attachments per message').optional(),
  })
  .refine((data) => data.content.trim().length > 0 || (data.attachmentIds && data.attachmentIds.length > 0), {
    message: 'Message content or at least one attachment is required',
  });

export const regenerateMessageSchema = z.object({
  conversationId: z.number(),
  aiModel: z.string().default('gemini-3.8-flash'),
  targetMessageId: z.number().optional(),
  mode: z.enum(['search', 'research']).optional(),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type RegenerateMessageInput = z.infer<typeof regenerateMessageSchema>;
