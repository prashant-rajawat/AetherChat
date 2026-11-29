/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Bot, User } from 'lucide-react';
import { LocalMessage } from '../hooks/useChatUI.js';

interface MessageBubbleProps {
  message: LocalMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex items-start space-x-3 w-full py-4 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
      <div
        className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 shadow-md ${
          isUser
            ? 'bg-indigo-600 text-white font-bold text-xs'
            : 'bg-gradient-to-tr from-purple-600 to-pink-600 text-white font-bold text-xs'
        }`}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      <div className={`max-w-[80%] space-y-1 ${isUser ? 'text-right' : 'text-left'}`}>
        <div className="flex items-center space-x-2 px-1">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {isUser ? 'You' : 'AetherChat Assistant'}
          </span>
          <span className="text-[10px] text-slate-400 font-mono">{message.timestamp}</span>
        </div>

        <div
          className={`p-4 rounded-2xl text-xs md:text-sm leading-relaxed shadow-sm ${
            isUser
              ? 'bg-indigo-600 text-white rounded-tr-none'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none'
          }`}
        >
          {message.content}
        </div>
      </div>
    </div>
  );
}
