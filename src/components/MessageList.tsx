/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { Message } from '../types/index.js';
import { MessageBubble } from './MessageBubble.js';
import { Sparkles, AlertCircle } from 'lucide-react';

interface MessageListProps {
  messages: Message[];
  isGenerating: boolean;
  errorMsg: string | null;
}

export function MessageList({ messages, isGenerating, errorMsg }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4 max-w-3xl w-full mx-auto select-text">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}

      {/* Unobtrusive Streaming Status (Perplexity Style) */}
      {isGenerating && messages[messages.length - 1]?.role !== 'model' && (
        <div className="w-full max-w-3xl mx-auto py-3 flex items-center space-x-3 text-xs text-neutral-500 dark:text-[#A1A1A1] animate-fadeIn">
          <div className="h-6 w-6 rounded-md bg-teal-500/10 border border-teal-500/30 text-[#20B2AA] flex items-center justify-center shrink-0">
            <Sparkles className="h-3.5 w-3.5 animate-spin" />
          </div>
          <div className="flex items-center space-x-2">
            <span className="h-2 w-2 rounded-full bg-teal-500 animate-pulse" />
            <span className="text-neutral-600 dark:text-[#A1A1A1]">
              Thinking and synthesizing response...
            </span>
          </div>
        </div>
      )}

      {/* Error Message Banner */}
      {errorMsg && (
        <div className="w-full max-w-3xl mx-auto my-3 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-400 text-xs flex items-center space-x-2.5 animate-fadeIn">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
          <span className="flex-1">{errorMsg}</span>
        </div>
      )}

      <div ref={bottomRef} className="h-4" />
    </div>
  );
}
