/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
  avatarUrl?: string;
}

export interface Message {
  id: number;
  conversationId: number;
  role: 'user' | 'model' | 'system';
  content: string;
  createdAt: string;
  provider?: string;
  model?: string;
}

export interface Conversation {
  id: number;
  title: string;
  aiModel: string;
  systemPrompt?: string;
  isPinned: boolean;
  updatedAt: string;
}

export interface HealthStatus {
  success: boolean;
  status: string;
  timestamp: string;
  database: string;
  uptime: number;
}
