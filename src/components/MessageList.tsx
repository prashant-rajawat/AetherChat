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
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 max-w-4xl w-full mx-auto">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}

      {isGenerating && messages[messages.length - 1]?.role !== 'model' && (
        <div className="flex items-center space-x-3 py-3 animate-fadeIn">
          <div className="h-8 w-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-md">
            <Sparkles className="h-4 w-4 animate-spin" />
          </div>
          <div className="px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 font-mono flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
            <span>Gemini is generating response...</span>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center space-x-2 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs my-4 max-w-xl mx-auto">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
