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

export type GenerationStatus = 'idle' | 'sending' | 'streaming' | 'completed' | 'error' | 'stopped';

export type ProviderIndicatorState =
  | 'ready'
  | 'connecting'
  | 'generating'
  | 'switching'
  | 'fallback'
  | 'error';

export interface ProviderStatusInfo {
  state: ProviderIndicatorState;
  requestedModel: string;
  activeProvider?: string;
  activeModel?: string;
  reason?: string;
}

export interface Message {
  id: number;
  conversationId: number;
  role: 'user' | 'model' | 'system';
  content: string;
  createdAt: string;
  provider?: string;
  model?: string;
  feedbackRating?: number | null;
}

export interface Conversation {
  id: number;
  title: string;
  aiModel: string;
  systemPrompt?: string;
  isPinned: boolean;
  isArchived: boolean;
  updatedAt: string;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  chatbotName: string;
  defaultProvider: string;
  defaultModel: string;
  systemInstructions?: string | null;
}

export interface HealthStatus {
  success: boolean;
  status: string;
  timestamp: string;
  database: string;
  uptime: number;
}
