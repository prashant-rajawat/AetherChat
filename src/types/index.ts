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

export type AttachmentProcessingStatus = 'ready' | 'extracted' | 'unsupported' | 'failed';
export type ComposerAttachmentUploadState = 'uploading' | 'ready' | 'extracted' | 'unsupported' | 'failed';

export interface AttachmentMetadata {
  id: number;
  conversationId: number | null;
  messageId: number | null;
  originalFilename: string;
  mimeType: string;
  fileExtension: string;
  fileSize: number;
  processingStatus: AttachmentProcessingStatus;
  extractionError?: string | null;
  hasExtractedText: boolean;
  kind: 'image' | 'document';
  createdAt?: string;
}

export interface ComposerAttachment {
  localId: string;
  file?: File;
  originalFilename: string;
  mimeType: string;
  fileExtension: string;
  fileSize: number;
  kind: 'image' | 'document';
  uploadState: ComposerAttachmentUploadState;
  progress: number;
  error?: string | null;
  previewUrl?: string;
  serverAttachment?: AttachmentMetadata;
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
  attachments?: AttachmentMetadata[];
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
