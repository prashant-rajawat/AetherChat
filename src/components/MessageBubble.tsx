/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sparkles, User, Copy, Check, ThumbsUp, ThumbsDown, Cpu } from 'lucide-react';
import { Message } from '../types/index.js';
import { submitFeedbackApi } from '../services/chatService.js';
import { MarkdownRenderer } from './MarkdownRenderer.js';

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState<number | null>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFeedback = async (rating: number) => {
    const success = await submitFeedbackApi(message.id, rating);
    if (success) {
      setFeedbackGiven(rating);
    }
  };

  const formattedTime = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (isUser) {
    return (
      <div className="w-full max-w-3xl mx-auto py-2 flex flex-col items-end group animate-fadeIn">
        <div className="flex items-center space-x-2 text-[11px] text-neutral-400 dark:text-[#777777] mb-1 px-1">
          <span className="font-medium text-neutral-600 dark:text-[#A1A1A1]">You</span>
          <span>·</span>
          <span className="font-mono">{formattedTime}</span>
        </div>

        {/* Clean, Non-Saturated User Message Card */}
        <div className="max-w-[90%] sm:max-w-[85%] rounded-2xl px-4 py-3 bg-neutral-200/80 dark:bg-[#242629] border border-neutral-300/80 dark:border-[#333538] text-neutral-900 dark:text-[#F5F5F5] text-sm md:text-base leading-relaxed whitespace-pre-wrap select-text">
          {message.content}
        </div>
      </div>
    );
  }

  // Assistant Response (Perplexity Style)
  return (
    <div className="w-full max-w-3xl mx-auto py-4 flex flex-col items-start group animate-fadeIn border-b border-neutral-100 dark:border-[#26282B]/60 pb-6">
      {/* Response Header */}
      <div className="flex items-center space-x-2.5 mb-2.5">
        <div className="h-6 w-6 rounded-md bg-teal-500/10 border border-teal-500/30 text-[#20B2AA] flex items-center justify-center shrink-0">
          <Sparkles className="h-3.5 w-3.5" />
        </div>
        <div className="flex items-center space-x-2 text-xs">
          <span className="font-semibold text-neutral-900 dark:text-[#F5F5F5]">AetherChat</span>
          {message.provider && (
            <>
              <span className="text-neutral-400 dark:text-[#777777]">·</span>
              <span className="text-[11px] font-mono text-teal-600 dark:text-[#20B2AA] bg-teal-500/10 px-1.5 py-0.5 rounded">
                {message.model || message.provider}
              </span>
            </>
          )}
          <span className="text-neutral-400 dark:text-[#777777]">·</span>
          <span className="text-[11px] text-neutral-400 dark:text-[#777777] font-mono">{formattedTime}</span>
        </div>
      </div>

      {/* Response Content using MarkdownRenderer */}
      <div className="w-full pl-0 sm:pl-8">
        <MarkdownRenderer content={message.content} />

        {/* Message Actions Bar (Perplexity Style: Copy & Feedback) */}
        {message.content && (
          <div className="flex items-center space-x-1.5 pt-4 mt-2">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy answer"
              aria-label="Copy answer"
              className="flex items-center space-x-1 px-2.5 py-1 rounded-md text-xs text-neutral-500 dark:text-[#A1A1A1] hover:text-neutral-900 dark:hover:text-[#F5F5F5] hover:bg-neutral-200/60 dark:hover:bg-[#202124] transition-colors"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-500" />
                  <span className="text-teal-500 text-[11px]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span className="text-[11px]">Copy</span>
                </>
              )}
            </button>

            <div className="h-3.5 w-px bg-neutral-200 dark:bg-[#333538] mx-1" />

            <button
              type="button"
              onClick={() => handleFeedback(1)}
              title="Good response"
              aria-label="Thumbs up"
              className={`p-1.5 rounded-md transition-colors ${
                feedbackGiven === 1
                  ? 'text-teal-500 bg-teal-500/10'
                  : 'text-neutral-400 dark:text-[#777777] hover:text-teal-500 hover:bg-neutral-200/60 dark:hover:bg-[#202124]'
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => handleFeedback(-1)}
              title="Poor response"
              aria-label="Thumbs down"
              className={`p-1.5 rounded-md transition-colors ${
                feedbackGiven === -1
                  ? 'text-rose-500 bg-rose-500/10'
                  : 'text-neutral-400 dark:text-[#777777] hover:text-rose-500 hover:bg-neutral-200/60 dark:hover:bg-[#202124]'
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
