/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  AlertTriangle,
  AlertCircle,
} from 'lucide-react';
import { AttachmentMetadata, Message } from '../types/index.js';
import { submitFeedbackApi } from '../services/chatService.js';
import { formatFileSize } from '../services/attachmentService.js';
import { MarkdownRenderer } from './MarkdownRenderer.js';
import { BrandMark } from './BrandLogo.js';
import { copyToClipboard } from '../utils/clipboard.js';

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  onRegenerate?: (messageId: number) => void;
}

function UserAttachmentCard({ att }: { att: AttachmentMetadata }) {
  const [imgFailed, setImgFailed] = useState(false);
  const ext = (att.fileExtension || '').toLowerCase();

  if (att.kind === 'image') {
    return (
      <div
        data-testid={`message-attachment-${att.originalFilename}`}
        className="flex items-center gap-2.5 p-2 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#DEDED6] dark:border-[#32353B] max-w-[240px]"
      >
        <div className="h-11 w-11 rounded-lg overflow-hidden bg-[#EAEAE4] dark:bg-[#25282C] border border-[#E2E2DB] dark:border-[#2E3137] flex items-center justify-center shrink-0">
          {!imgFailed && att.id > 0 ? (
            <img
              src={`/api/attachments/${att.id}/content`}
              alt={att.originalFilename}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p
            title={att.originalFilename}
            className="text-xs font-medium text-[#1C1D1F] dark:text-[#F2F2EF] truncate"
          >
            {att.originalFilename}
          </p>
          <p className="text-[11px] font-mono tabular-nums text-[#5C5E64] dark:text-[#A1A5AC] mt-0.5">
            {formatFileSize(att.fileSize)}
          </p>
        </div>
      </div>
    );
  }

  const DocIcon =
    ext === '.xls' || ext === '.xlsx' || ext === '.csv'
      ? FileSpreadsheet
      : ext === '.ppt' || ext === '.pptx'
        ? Presentation
        : FileText;

  return (
    <div
      data-testid={`message-attachment-${att.originalFilename}`}
      className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#DEDED6] dark:border-[#32353B] max-w-[260px]"
    >
      <div className="h-8 w-8 rounded-lg bg-[#EAEAE4] dark:bg-[#25282C] border border-[#E2E2DB] dark:border-[#2E3137] flex items-center justify-center shrink-0">
        <DocIcon className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
      </div>
      <div className="min-w-0 flex-1">
        <p
          title={att.originalFilename}
          className="text-xs font-medium text-[#1C1D1F] dark:text-[#F2F2EF] truncate"
        >
          {att.originalFilename}
        </p>
        <div className="flex items-center gap-1.5 text-[11px] text-[#5C5E64] dark:text-[#A1A5AC] mt-0.5">
          <span className="font-mono tabular-nums">{formatFileSize(att.fileSize)}</span>
          {att.processingStatus === 'unsupported' && (
            <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-3 w-3" />
              <span>Unsupported</span>
            </span>
          )}
          {att.processingStatus === 'failed' && (
            <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-3 w-3" />
              <span>Unreadable</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function MessageBubble({ message, isStreaming = false, onRegenerate }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [feedbackGiven, setFeedbackGiven] = useState<number | null>(message.feedbackRating ?? null);
  const [isFeedbackPending, setIsFeedbackPending] = useState(false);

  useEffect(() => {
    setFeedbackGiven(message.feedbackRating ?? null);
  }, [message.feedbackRating]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(message.content);
    if (ok) {
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
    } else {
      setCopyStatus('error');
      setTimeout(() => setCopyStatus('idle'), 2500);
    }
  };

  const handleFeedback = async (rating: number) => {
    if (isStreaming || isFeedbackPending || message.id <= 0) return;
    setIsFeedbackPending(true);
    const success = await submitFeedbackApi(message.id, rating);
    if (success) {
      setFeedbackGiven(rating);
    }
    setIsFeedbackPending(false);
  };

  const formattedTime = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (isUser) {
    const hasAttachments = Array.isArray(message.attachments) && message.attachments.length > 0;
    const hasText = Boolean(message.content && message.content.trim());

    return (
      <div className="w-full max-w-3xl mx-auto py-2 flex flex-col items-end group animate-fadeIn">
        <div className="flex items-center space-x-2 text-[11px] text-[#84878E] dark:text-[#72767E] mb-1.5 px-1">
          <span className="font-medium text-[#5C5E64] dark:text-[#A1A5AC]">You</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{formattedTime}</span>
        </div>

        {hasAttachments && (
          <div className="max-w-[90%] sm:max-w-[80%] flex flex-wrap justify-end gap-2 mb-2">
            {message.attachments!.map((att) => (
              <UserAttachmentCard key={att.id} att={att} />
            ))}
          </div>
        )}

        {hasText && (
          <div className="max-w-[90%] sm:max-w-[80%] rounded-2xl px-4 py-3 bg-[#EAEAE4] dark:bg-[#25282C] border border-[#DEDED6] dark:border-[#32353B] text-[#1C1D1F] dark:text-[#F2F2EF] text-[15px] leading-relaxed whitespace-pre-wrap select-text">
            {message.content}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full max-w-3xl mx-auto py-4 flex flex-col items-start group animate-fadeIn border-b border-[#E2E2DB]/80 dark:border-[#2A2D32]/80 pb-6">
      {/* Assistant Header */}
      <div className="flex items-center space-x-2.5 mb-2.5 flex-wrap gap-y-1">
        <div className="h-6 w-6 rounded-md bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 border border-[#0F766E]/25 dark:border-[#2DD4BF]/25 text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center shrink-0">
          <BrandMark size={14} className={isStreaming ? 'animate-pulse' : ''} />
        </div>
        <div className="flex items-center flex-wrap gap-x-2 text-xs">
          <span className="font-semibold text-[#1C1D1F] dark:text-[#F2F2EF]">AetherChat</span>
          {(message.model || message.provider) && (
            <>
              <span aria-hidden="true" className="text-[#84878E]">·</span>
              <span
                data-testid="message-model-badge"
                className="text-[11px] font-mono text-[#0F766E] dark:text-[#2DD4BF]"
              >
                {message.provider && message.model && message.provider !== message.model
                  ? `${message.provider} · ${message.model}`
                  : message.model || message.provider}
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-[#84878E]">·</span>
          <span className="text-[11px] text-[#84878E] dark:text-[#72767E] font-mono tabular-nums">
            {formattedTime}
          </span>
        </div>
      </div>

      {/* Response Content */}
      <div className="w-full pl-0 sm:pl-8.5">
        {isStreaming && !message.content ? (
          <div className="flex items-center space-x-2.5 py-2 text-xs text-[#5C5E64] dark:text-[#A1A5AC]">
            <span className="h-2 w-2 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] animate-pulse" />
            <span>Synthesizing response...</span>
          </div>
        ) : (
          <>
            <MarkdownRenderer content={message.content} />
            {isStreaming && (
              <div className="inline-flex items-center space-x-1.5 mt-2.5 text-[11px] text-[#0F766E] dark:text-[#2DD4BF]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] animate-pulse" />
                <span>Streaming...</span>
              </div>
            )}
          </>
        )}

        {/* Message Actions */}
        {!isStreaming && message.content && (
          <div className="flex items-center flex-wrap gap-1 pt-4 mt-2">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy response"
              aria-label="Copy response"
              className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] hover:bg-[#EAEAE4] dark:hover:bg-[#25282C] transition-colors cursor-pointer"
            >
              {copyStatus === 'copied' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
                  <span className="text-[#0F766E] dark:text-[#2DD4BF] text-[11px] font-medium">
                    Copied
                  </span>
                </>
              ) : copyStatus === 'error' ? (
                <>
                  <Copy className="h-3.5 w-3.5 text-rose-500" />
                  <span className="text-rose-600 dark:text-rose-400 text-[11px]">Copy failed</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span className="text-[11px]">Copy</span>
                </>
              )}
            </button>

            {onRegenerate && (
              <button
                type="button"
                onClick={() => onRegenerate(message.id)}
                title="Regenerate response"
                aria-label="Regenerate response"
                className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] hover:bg-[#EAEAE4] dark:hover:bg-[#25282C] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="text-[11px]">Regenerate</span>
              </button>
            )}

            <div className="h-3.5 w-px bg-[#E2E2DB] dark:bg-[#2A2D32] mx-1" />

            <button
              type="button"
              onClick={() => handleFeedback(1)}
              disabled={isFeedbackPending}
              title="Good response"
              aria-label="Thumbs up"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                feedbackGiven === 1
                  ? 'text-[#0F766E] dark:text-[#2DD4BF] bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12'
                  : 'text-[#84878E] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] hover:bg-[#EAEAE4] dark:hover:bg-[#25282C]'
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => handleFeedback(-1)}
              disabled={isFeedbackPending}
              title="Poor response"
              aria-label="Thumbs down"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                feedbackGiven === -1
                  ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10'
                  : 'text-[#84878E] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-[#EAEAE4] dark:hover:bg-[#25282C]'
              }`}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
