/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AIAttachmentPayload {
  id: number;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  kind: 'image' | 'document';
  processingStatus: 'pending' | 'ready' | 'extracted' | 'failed' | 'unsupported';
  extractedText?: string;
  extractionError?: string;
  imageBase64?: string;
}

export interface AIMessage {
  role: 'user' | 'model' | 'system';
  content: string;
  attachments?: AIAttachmentPayload[];
}

export interface AIProviderStatusEvent {
  state: 'connecting' | 'switching' | 'generating' | 'fallback';
  provider: string;
  model: string;
  requestedModel: string;
  isFallback: boolean;
  reason?: string;
}

export interface AIProviderOptions {
  model: string;
  messages: AIMessage[];
  signal?: AbortSignal;
  onStatus?: (status: AIProviderStatusEvent) => void;
  userId?: number;
}

export interface AIExecutionResult {
  stream: AsyncGenerator<string, void, unknown>;
  providerName: string;
  modelUsed: string;
  requestedModel?: string;
  isFallback?: boolean;
}

export interface IAIProvider {
  name: string;
  isConfigured(): boolean;
  generateStream(options: AIProviderOptions): Promise<AsyncGenerator<string, void, unknown>>;
}

export type ProviderStatusState = 'checking' | 'available' | 'unavailable' | 'fallback' | 'unconfigured';

export function modelSupportsImages(providerName: string, modelId: string): boolean {
  const p = (providerName || '').toLowerCase();
  const m = (modelId || '').toLowerCase();

  if (p.includes('gemini') || p.includes('google') || m.startsWith('gemini')) {
    return true;
  }

  // Known text-only hosted models on Groq / NVIDIA / FreeLLM
  if (
    m.includes('gpt-oss') ||
    m.includes('nemotron-3.5-lightning') ||
    m.includes('deepseek') ||
    m.includes('codestral') ||
    m.startsWith('freellm-')
  ) {
    return false;
  }

  if (
    m.includes('gpt-4o') ||
    m.includes('gpt-4-turbo') ||
    m.includes('claude-3') ||
    m.includes('claude-sonnet-4') ||
    m.includes('vision') ||
    m.includes('pixtral') ||
    m.includes('qwen-vl') ||
    m.includes('qwen2-vl')
  ) {
    return true;
  }

  return false;
}
