/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Bot, User, Copy, Check, Cpu, ThumbsUp, ThumbsDown } from 'lucide-react';
import { Message } from '../types/index.js';
import { submitFeedbackApi } from '../services/chatService.js';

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

  return (
    <div className={`flex items-start space-x-3 w-full py-4 group ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
      <div
        className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 shadow-md ${
          isUser
            ? 'bg-indigo-600 text-white font-bold text-xs'
            : 'bg-gradient-to-tr from-purple-600 to-pink-600 text-white font-bold text-xs'
        }`}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      <div className={`max-w-[85%] space-y-1 ${isUser ? 'text-right' : 'text-left'}`}>
        <div className={`flex items-center space-x-2 px-1 ${isUser ? 'justify-end' : ''}`}>
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {isUser ? 'You' : 'AetherChat Multi-Engine AI'}
          </span>
          <span className="text-[10px] text-slate-400 font-mono">{formattedTime}</span>
          {!isUser && message.provider && (
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
              <Cpu className="h-2.5 w-2.5" />
              <span>{message.provider}</span>
            </span>
          )}
        </div>

        <div className="relative group/bubble space-y-2">
          <div
            className={`p-4 rounded-2xl text-xs md:text-sm leading-relaxed shadow-sm whitespace-pre-wrap font-sans ${
              isUser
                ? 'bg-indigo-600 text-white rounded-tr-none'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none'
            }`}
          >
            {message.content}
          </div>

          {!isUser && message.content && (
            <div className="flex items-center space-x-2 px-1">
              <button
                onClick={handleCopy}
                title="Copy response"
                aria-label="Copy response"
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 text-[11px] transition-all"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                onClick={() => handleFeedback(1)}
                title="Thumbs up"
                aria-label="Thumbs up"
                className={`p-1.5 rounded-lg transition-all ${
                  feedbackGiven === 1
                    ? 'bg-emerald-500/20 text-emerald-500'
                    : 'bg-slate-200/60 dark:bg-slate-800 text-slate-500 hover:text-emerald-500'
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" />
              </button>

              <button
                onClick={() => handleFeedback(-1)}
                title="Thumbs down"
                aria-label="Thumbs down"
                className={`p-1.5 rounded-lg transition-all ${
                  feedbackGiven === -1
                    ? 'bg-rose-500/20 text-rose-500'
                    : 'bg-slate-200/60 dark:bg-slate-800 text-slate-500 hover:text-rose-500'
                }`}
              >
                <ThumbsDown className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
