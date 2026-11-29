/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { z } from 'zod';

export const sendMessageSchema = z.object({
  conversationId: z.number().optional().nullable(),
  content: z.string().min(1, 'Message content cannot be empty').max(10000, 'Message is too long'),
  aiModel: z.string().default('gemini-3.8-flash'),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
