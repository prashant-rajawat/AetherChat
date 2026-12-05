/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { Message } from '../types/index.js';
import { MessageBubble } from './MessageBubble.js';
import { BrandMark } from './BrandLogo.js';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface MessageListProps {
  messages: Message[];
  isGenerating: boolean;
  errorMsg: string | null;
  onRegenerate?: (messageId?: number) => void;
  onRetry?: () => void;
}

export function MessageList({
  messages,
  isGenerating,
  errorMsg,
  onRegenerate,
  onRetry,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating]);

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-4 max-w-3xl w-full mx-auto select-text">
      {messages.map((msg, idx) => (
        <MessageBubble
          key={msg.id}
          message={msg}
          isStreaming={isGenerating && idx === messages.length - 1 && msg.role === 'model'}
          onRegenerate={!isGenerating ? onRegenerate : undefined}
        />
      ))}

      {/* Fallback Streaming Status when model placeholder hasn't appeared yet */}
      {isGenerating && messages[messages.length - 1]?.role !== 'model' && (
        <div className="w-full max-w-3xl mx-auto py-3 flex items-center space-x-3 text-xs text-[#5C5E64] dark:text-[#A1A5AC] animate-fadeIn">
          <div className="h-6 w-6 rounded-md bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 border border-[#0F766E]/25 dark:border-[#2DD4BF]/25 text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center shrink-0">
            <BrandMark size={14} className="animate-pulse" />
          </div>
          <div className="flex items-center space-x-2">
            <span className="h-2 w-2 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] animate-pulse" />
            <span>Synthesizing response...</span>
          </div>
        </div>
      )}

      {/* Error Message Banner with Retry Action */}
      {errorMsg && (
        <div
          role="alert"
          className="w-full max-w-3xl mx-auto my-3 p-3.5 rounded-xl bg-rose-500/8 border border-rose-500/25 text-rose-700 dark:text-rose-400 text-xs flex items-center justify-between gap-3 animate-fadeIn"
        >
          <div className="flex items-center space-x-2.5 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span className="flex-1 break-words">{errorMsg}</span>
          </div>
          {!isGenerating && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              title="Retry response without duplicating your message"
              className="shrink-0 inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-500/12 hover:bg-rose-500/20 border border-rose-500/30 text-rose-700 dark:text-rose-300 font-medium transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      <div ref={bottomRef} className="h-4" />
    </div>
  );
}
