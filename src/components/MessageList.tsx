/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { LocalMessage } from '../hooks/useChatUI.js';
import { MessageBubble } from './MessageBubble.js';
import { Info } from 'lucide-react';

interface MessageListProps {
  messages: LocalMessage[];
}

export function MessageList({ messages }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 max-w-4xl w-full mx-auto">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}

      {/* Phase 1 information banner */}
      <div className="flex items-center space-x-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs my-4 max-w-xl mx-auto">
        <Info className="h-4 w-4 shrink-0" />
        <span>
          Phase 1 UI Shell Mode: Messages are stored locally in your session. Live Gemini AI response generation will be connected in Phase 3.
        </span>
      </div>

      <div ref={bottomRef} />
    </div>
  );
}
