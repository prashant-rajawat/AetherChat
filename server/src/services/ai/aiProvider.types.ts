/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AIMessage {
  role: 'user' | 'model' | 'system';
  content: string;
}

export interface AIProviderOptions {
  model: string;
  messages: AIMessage[];
  signal?: AbortSignal;
}

export interface AIExecutionResult {
  stream: AsyncGenerator<string, void, unknown>;
  providerName: string;
  modelUsed: string;
}

export interface IAIProvider {
  name: string;
  isConfigured(): boolean;
  generateStream(options: AIProviderOptions): Promise<AsyncGenerator<string, void, unknown>>;
}

export type ProviderStatusState = 'checking' | 'available' | 'unavailable' | 'fallback' | 'unconfigured';
