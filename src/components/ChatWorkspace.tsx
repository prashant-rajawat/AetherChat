/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PanelLeftOpen, Menu, Sparkles } from 'lucide-react';
import { Conversation, Message } from '../types/index.js';
import { WelcomeScreen } from './WelcomeScreen.js';
import { MessageList } from './MessageList.js';
import { MessageComposer } from './MessageComposer.js';

interface ChatWorkspaceProps {
  session: Conversation | null;
  messages: Message[];
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onOpenMobileNav: () => void;
  composerText: string;
  setComposerText: (text: string) => void;
  onSendMessage: (text: string) => void;
  onStopGeneration: () => void;
  isGenerating: boolean;
  errorMsg: string | null;
}

export function ChatWorkspace({
  session,
  messages,
  isSidebarOpen,
  onToggleSidebar,
  onOpenMobileNav,
  composerText,
  setComposerText,
  onSendMessage,
  onStopGeneration,
  isGenerating,
  errorMsg,
}: ChatWorkspaceProps) {
  const hasMessages = messages.length > 0;
  const sessionTitle = session?.title || 'New Conversation';
  const sessionModel = session?.aiModel || 'gemini-3.8-flash';

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-100 dark:bg-slate-950 overflow-hidden relative">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-4 py-3 flex items-center justify-between z-10">
        <div className="flex items-center space-x-3">
          {!isSidebarOpen && (
            <button
              onClick={onToggleSidebar}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="hidden md:flex p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            >
              <PanelLeftOpen className="h-5 w-5" />
            </button>
          )}
          <button
            onClick={onOpenMobileNav}
            title="Open menu"
            aria-label="Open menu"
            className="md:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate max-w-xs md:max-w-md">
              {sessionTitle}
            </h2>
            <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono">
              Model: {sessionModel}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <Sparkles className="h-3 w-3" />
            <span>Gemini API Active</span>
          </span>
        </div>
      </header>

      {/* Main Conversation Area or Welcome Screen */}
      {hasMessages ? (
        <MessageList messages={messages} isGenerating={isGenerating} errorMsg={errorMsg} />
      ) : (
        <WelcomeScreen onSelectPrompt={(prompt) => setComposerText(prompt)} />
      )}

      {/* Message Composer Area */}
      <div className="p-2 md:p-4 bg-gradient-to-t from-slate-100 dark:from-slate-950 via-slate-100/80 dark:via-slate-950/80 to-transparent">
        <MessageComposer
          value={composerText}
          onChange={setComposerText}
          onSend={() => onSendMessage(composerText)}
          onStop={onStopGeneration}
          isGenerating={isGenerating}
          selectedModel={sessionModel}
        />
      </div>
    </div>
  );
}
