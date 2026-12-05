/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState } from 'react';
import {
  ArrowUp,
  Paperclip,
  Square,
  Search,
  Layers,
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  X,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { ModelSelector, getModelDisplayInfo } from './ModelSelector.js';
import { AttachmentMetadata, ComposerAttachment } from '../types/index.js';
import {
  ATTACHMENT_ACCEPT_ATTRIBUTE,
  formatFileSize,
  modelSupportsImageAttachments,
} from '../services/attachmentService.js';
import { useAttachments } from '../hooks/useAttachments.js';

interface MessageComposerProps {
  value: string;
  onChange: (val: string) => void;
  onSend: (
    textToSend: string,
    mode: 'search' | 'research',
    attachments?: AttachmentMetadata[]
  ) => void;
  onStop: () => void;
  isGenerating: boolean;
  selectedModel: string;
  onSelectModel?: (model: string) => void;
  conversationId?: number | null;
  attachments?: ComposerAttachment[];
  attachmentNotice?: string | null;
  onClearAttachmentNotice?: () => void;
  onAddFiles?: (files: FileList | File[]) => void;
  onRetryAttachment?: (localId: string) => void;
  onRemoveAttachment?: (localId: string) => void;
  onConsumeAttachments?: () => AttachmentMetadata[];
  isWorkspaceDragActive?: boolean;
  workspaceManagesDrop?: boolean;
}

function getDocumentIcon(ext: string) {
  const clean = (ext || '').toLowerCase();
  if (clean === '.xls' || clean === '.xlsx' || clean === '.csv') {
    return <FileSpreadsheet className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />;
  }
  if (clean === '.ppt' || clean === '.pptx') {
    return <Presentation className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />;
  }
  return <FileText className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />;
}

export function MessageComposer({
  value,
  onChange,
  onSend,
  onStop,
  isGenerating,
  selectedModel,
  onSelectModel,
  conversationId = null,
  attachments: controlledAttachments,
  attachmentNotice: controlledNotice,
  onClearAttachmentNotice,
  onAddFiles,
  onRetryAttachment,
  onRemoveAttachment,
  onConsumeAttachments,
  isWorkspaceDragActive = false,
  workspaceManagesDrop = false,
}: MessageComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'search' | 'research'>('search');
  const [localDragOver, setLocalDragOver] = useState(false);

  const internalAttachments = useAttachments(conversationId);
  const isControlled = controlledAttachments !== undefined;

  const activeAttachments = isControlled
    ? controlledAttachments
    : internalAttachments.attachments;
  const activeNotice = isControlled
    ? controlledNotice
    : internalAttachments.attachmentNotice;
  const handleClearNotice = isControlled
    ? onClearAttachmentNotice
    : internalAttachments.clearAttachmentNotice;
  const handleAddFiles = onAddFiles || internalAttachments.addFiles;
  const handleRetry = onRetryAttachment || internalAttachments.retryAttachment;
  const handleRemove = onRemoveAttachment || internalAttachments.removeAttachment;
  const handleConsume = onConsumeAttachments || internalAttachments.consumeSendableAttachments;

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [value]);

  const isUploadingAny = activeAttachments.some((a) => a.uploadState === 'uploading');
  const hasSendableAttachments = activeAttachments.some(
    (a) =>
      a.serverAttachment &&
      (a.uploadState === 'ready' ||
        a.uploadState === 'extracted' ||
        a.uploadState === 'unsupported')
  );
  const hasImageAttachment = activeAttachments.some((a) => a.kind === 'image');
  const imageCapabilityMismatch =
    hasImageAttachment && !modelSupportsImageAttachments(selectedModel);
  const selectedModelDisplay = getModelDisplayInfo(selectedModel);

  const hasSendableContent =
    !isUploadingAny && (Boolean(value.trim()) || hasSendableAttachments);

  const handleSubmit = () => {
    if (isGenerating || isUploadingAny) return;
    const trimmed = value.trim();
    const sentAttachments = handleConsume();

    if (!trimmed && sentAttachments.length === 0) return;

    if (sentAttachments.length > 0) {
      onSend(trimmed, mode, sentAttachments);
    } else {
      onSend(trimmed, mode);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await handleAddFiles(files);
    }
    e.target.value = '';
  };

  const handleComposerDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (workspaceManagesDrop) return;
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!localDragOver) setLocalDragOver(true);
  };

  const handleComposerDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (workspaceManagesDrop) return;
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setLocalDragOver(false);
  };

  const handleComposerDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    if (workspaceManagesDrop) return;
    e.preventDefault();
    setLocalDragOver(false);
    const files = e.dataTransfer?.files;
    if (files && files.length > 0 && !isGenerating) {
      await handleAddFiles(files);
    }
  };

  const isHighlightedDrag = isWorkspaceDragActive || localDragOver;

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div
        onDragOver={handleComposerDragOver}
        onDragLeave={handleComposerDragLeave}
        onDrop={handleComposerDrop}
        className={`relative bg-[#FFFFFF] dark:bg-[#1E2023] border rounded-2xl shadow-sm transition-colors p-3 sm:p-4 ${
          isHighlightedDrag
            ? 'border-[#0F766E] dark:border-[#2DD4BF] ring-2 ring-[#0F766E]/20 dark:ring-[#2DD4BF]/20'
            : 'border-[#D8D8D0] dark:border-[#2E3137] hover:border-[#C5C5BC] dark:hover:border-[#3A3E46] focus-within:border-[#0F766E] dark:focus-within:border-[#2DD4BF]'
        }`}
      >
        {/* Attachment Preview Grid */}
        {activeAttachments.length > 0 && (
          <div
            data-testid="composer-attachments-list"
            className="mb-3 flex flex-wrap gap-2"
          >
            {activeAttachments.map((att) => {
              const isFailed = att.uploadState === 'failed';
              const isUnsupported = att.uploadState === 'unsupported';
              const isUploading = att.uploadState === 'uploading';
              const isExtracted = att.uploadState === 'extracted';

              return (
                <div
                  key={att.localId}
                  data-testid={`composer-attachment-${att.originalFilename}`}
                  className={`group relative flex items-center gap-2.5 pl-2 pr-2 py-2 rounded-xl border text-xs max-w-full sm:max-w-[260px] transition-colors ${
                    isFailed
                      ? 'bg-rose-500/6 border-rose-500/30 text-[#1C1D1F] dark:text-[#F2F2EF]'
                      : isUnsupported
                        ? 'bg-amber-500/8 border-amber-500/30 text-[#1C1D1F] dark:text-[#F2F2EF]'
                        : 'bg-[#F7F7F4] dark:bg-[#25282C] border-[#DEDED6] dark:border-[#32353B] text-[#1C1D1F] dark:text-[#F2F2EF]'
                  }`}
                >
                  {/* Thumbnail or Type Icon */}
                  {att.kind === 'image' ? (
                    <div className="h-9 w-9 rounded-lg overflow-hidden bg-[#EAEAE4] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2E3137] flex items-center justify-center shrink-0">
                      {att.previewUrl ? (
                        <img
                          src={att.previewUrl}
                          alt={att.originalFilename}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                      )}
                    </div>
                  ) : (
                    <div className="h-9 w-9 rounded-lg bg-[#EAEAE4] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2E3137] flex items-center justify-center shrink-0">
                      {getDocumentIcon(att.fileExtension)}
                    </div>
                  )}

                  {/* Metadata & Status */}
                  <div className="min-w-0 flex-1">
                    <p
                      title={att.originalFilename}
                      className="font-medium text-xs text-[#1C1D1F] dark:text-[#F2F2EF] truncate"
                    >
                      {att.originalFilename}
                    </p>

                    <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[#5C5E64] dark:text-[#A1A5AC]">
                      <span className="font-mono tabular-nums shrink-0">
                        {formatFileSize(att.fileSize)}
                      </span>
                      <span aria-hidden="true">·</span>

                      {isUploading && (
                        <span className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#2DD4BF] font-medium truncate">
                          <Loader2 className="h-3 w-3 animate-spin shrink-0" />
                          <span className="tabular-nums">Uploading {att.progress}%</span>
                        </span>
                      )}

                      {isExtracted && (
                        <span className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#2DD4BF] font-medium truncate">
                          <CheckCircle2 className="h-3 w-3 shrink-0" />
                          <span>Extracted</span>
                        </span>
                      )}

                      {att.uploadState === 'ready' && (
                        <span className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#2DD4BF] font-medium truncate">
                          <CheckCircle2 className="h-3 w-3 shrink-0" />
                          <span>Ready</span>
                        </span>
                      )}

                      {isUnsupported && (
                        <span
                          title={att.error || 'Format does not support text extraction'}
                          className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium truncate"
                        >
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          <span>Unsupported</span>
                        </span>
                      )}

                      {isFailed && (
                        <span
                          title={att.error || 'Upload or extraction failed'}
                          className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium truncate"
                        >
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span>Failed</span>
                        </span>
                      )}
                    </div>

                    {isUploading && (
                      <div className="mt-1.5 h-1 w-full rounded-full bg-[#E2E2DB] dark:bg-[#32353B] overflow-hidden">
                        <div
                          className="h-full bg-[#0F766E] dark:bg-[#2DD4BF] transition-all duration-150"
                          style={{ width: `${Math.max(8, att.progress)}%` }}
                        />
                      </div>
                    )}

                    {(isFailed || isUnsupported) && att.error && (
                      <p className="mt-0.5 text-[10px] leading-snug text-rose-600 dark:text-rose-400 line-clamp-2">
                        {att.error}
                      </p>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-1 shrink-0">
                    {isFailed && att.file && (
                      <button
                        type="button"
                        onClick={() => handleRetry(att.localId)}
                        title={`Retry ${att.originalFilename}`}
                        aria-label={`Retry ${att.originalFilename}`}
                        className="p-1 rounded-md text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] hover:bg-[#EAEAE4] dark:hover:bg-[#32353B] transition-colors cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemove(att.localId)}
                      title={`Remove ${att.originalFilename}`}
                      aria-label={`Remove ${att.originalFilename}`}
                      className="p-1 rounded-md text-[#84878E] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] hover:bg-[#EAEAE4] dark:hover:bg-[#32353B] transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Model Vision Capability Notice */}
        {imageCapabilityMismatch && (
          <div
            role="status"
            className="mb-2.5 flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-500/8 border border-amber-500/25 text-[11px] text-amber-800 dark:text-amber-300"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>{selectedModelDisplay.name}</strong> is text-only and cannot read images directly. Switch to a vision-capable Gemini model or send to automatically route via vision fallback if configured.
            </span>
          </div>
        )}

        {/* Attachment Validation / Rejection Notice */}
        {activeNotice && (
          <div
            role="alert"
            className="mb-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-rose-500/8 border border-rose-500/25 text-[11px] text-rose-700 dark:text-rose-400"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
              <span className="break-words">{activeNotice}</span>
            </div>
            {handleClearNotice && (
              <button
                type="button"
                onClick={handleClearNotice}
                aria-label="Dismiss attachment error"
                className="p-0.5 rounded hover:bg-rose-500/15 shrink-0 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

        {/* Hidden Multi-File Input */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ATTACHMENT_ACCEPT_ATTRIBUTE}
          onChange={handleFileChange}
          aria-label="Upload attachments"
          className="hidden"
        />

        {/* Multiline Textarea */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything or drop files to attach..."
          aria-label="Message input"
          className="w-full bg-transparent text-[15px] sm:text-base text-[#1C1D1F] dark:text-[#F2F2EF] placeholder-[#84878E] dark:placeholder-[#72767E] focus:outline-none resize-none max-h-48 px-1 py-1 leading-relaxed"
        />

        {/* Bottom Toolbar */}
        <div className="flex items-center justify-between pt-3 mt-1.5 border-t border-[#EFEFEA] dark:border-[#2A2D32] gap-2">
          {/* Left Controls: Search/Research Mode & Attachment */}
          <div className="flex items-center space-x-1 sm:space-x-1.5">
            <button
              type="button"
              onClick={() => setMode('search')}
              title="Standard concise response mode"
              aria-pressed={mode === 'search'}
              className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mode === 'search'
                  ? 'bg-[#EFEFEA] dark:bg-[#25282C] text-[#0F766E] dark:text-[#2DD4BF]'
                  : 'text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('research')}
              title="Deep structured research response mode"
              aria-pressed={mode === 'research'}
              className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mode === 'research'
                  ? 'bg-[#EFEFEA] dark:bg-[#25282C] text-[#0F766E] dark:text-[#2DD4BF]'
                  : 'text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Research</span>
            </button>

            <div className="h-4 w-px bg-[#E2E2DB] dark:bg-[#2A2D32] mx-0.5" />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isGenerating}
              title="Attach files (PDF, Word, Excel, CSV, PowerPoint, Text, Markdown, Images · max 10 MB each)"
              aria-label="Attach file"
              className="p-2 rounded-lg text-[#5C5E64] hover:text-[#1C1D1F] dark:text-[#A1A5AC] dark:hover:text-[#F2F2EF] hover:bg-[#EFEFEA] dark:hover:bg-[#25282C] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Paperclip className="h-4 w-4" />
            </button>
          </div>

          {/* Right Controls: Model Selector & Submit/Stop */}
          <div className="flex items-center space-x-2">
            <ModelSelector
              selectedModelId={selectedModel}
              onSelectModel={(newModel) => {
                if (onSelectModel) onSelectModel(newModel);
              }}
              disabled={isGenerating}
            />

            {isGenerating ? (
              <button
                type="button"
                onClick={onStop}
                title="Stop response generation"
                aria-label="Stop generation"
                className="h-9 w-9 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center transition-colors shadow-xs cursor-pointer shrink-0"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!hasSendableContent}
                title={isUploadingAny ? 'Waiting for uploads to finish' : 'Send message (Enter)'}
                aria-label="Send message"
                className={`h-9 w-9 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                  hasSendableContent
                    ? 'bg-[#0F766E] hover:bg-[#0D645D] dark:bg-[#20B2AA] dark:hover:bg-[#2DD4BF] text-white dark:text-[#0B1313] shadow-xs cursor-pointer'
                    : 'bg-[#EAEAE4] dark:bg-[#25282C] text-[#9A9DA4] dark:text-[#555961] cursor-not-allowed'
                }`}
              >
                <ArrowUp className="h-4 w-4 stroke-[2.25]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
