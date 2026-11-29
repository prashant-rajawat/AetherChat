/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect } from 'react';
import { Send, Paperclip, Smile, Cpu } from 'lucide-react';

interface MessageComposerProps {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  selectedModel: string;
}

export function MessageComposer({ value, onChange, onSend, selectedModel }: MessageComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (value.trim()) {
        onSend();
      }
    }
  };

  return (
    <div className="max-w-4xl w-full mx-auto p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-lg p-3 space-y-3 focus-within:ring-2 focus-within:ring-indigo-500/50 transition-all">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message here... (Press Enter to send, Shift + Enter for new line)"
          className="w-full bg-transparent text-xs md:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none resize-none max-h-40 px-2 py-1"
        />

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-2">
            <button
              disabled
              title="File attachments will be supported in a future phase"
              aria-label="Attachments disabled placeholder"
              className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-not-allowed transition-all"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <div className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-400">
              <Cpu className="h-3 w-3 text-indigo-500" />
              <span>{selectedModel}</span>
            </div>
          </div>

          <button
            onClick={onSend}
            disabled={!value.trim()}
            title="Send Message"
            aria-label="Send Message"
            className={`p-2.5 rounded-2xl font-medium transition-all flex items-center justify-center ${
              value.trim()
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
