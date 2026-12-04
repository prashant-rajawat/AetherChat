/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { PanelLeftOpen, Menu, Sparkles, Activity } from 'lucide-react';
import { Conversation, Message } from '../types/index.js';
import { WelcomeScreen } from './WelcomeScreen.js';
import { MessageList } from './MessageList.js';
import { MessageComposer } from './MessageComposer.js';
import { fetchProviderStatusApi } from '../services/chatService.js';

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
  selectedModel: string;
  onSelectModel: (model: string) => void;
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
  selectedModel,
  onSelectModel,
}: ChatWorkspaceProps) {
  const [providerStatus, setProviderStatus] = useState<any>(null);
  const hasMessages = messages.length > 0;
  const sessionTitle = session?.title || 'New Thread';
  const sessionModel = session?.aiModel || selectedModel || 'gemini-3.8-flash';

  useEffect(() => {
    fetchProviderStatusApi().then((status) => {
      if (status) setProviderStatus(status);
    });
  }, []);

  return (
    <div className="flex-1 flex flex-col h-full bg-[#F9F9FA] dark:bg-[#191A1C] overflow-hidden relative select-text transition-colors">
      {/* Top Navbar (Perplexity Minimal Header) */}
      <header className="border-b border-[#E5E5E8] dark:border-[#26282B] bg-[#F9F9FA]/90 dark:bg-[#191A1C]/90 backdrop-blur-md px-4 py-2.5 flex items-center justify-between z-10 shrink-0">
        <div className="flex items-center space-x-2.5 min-w-0">
          {!isSidebarOpen && (
            <button
              onClick={onToggleSidebar}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="hidden md:flex p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-[#A1A1A1] dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-[#202124] transition-colors"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}

          <button
            onClick={onOpenMobileNav}
            title="Open menu"
            aria-label="Open menu"
            className="md:hidden p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-[#A1A1A1] dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-[#202124] transition-colors"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-[#F5F5F5] truncate max-w-xs sm:max-w-md md:max-w-lg">
              {sessionTitle}
            </h2>
            <div className="flex items-center space-x-1.5 text-[11px] text-neutral-500 dark:text-[#777777]">
              <span>Model:</span>
              <span className="font-mono text-neutral-700 dark:text-[#A1A1A1]">{sessionModel}</span>
            </div>
          </div>
        </div>

        {/* Real Provider Health Status */}
        <div className="flex items-center space-x-2 shrink-0">
          {providerStatus ? (
            <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-neutral-200/50 dark:bg-[#202124] border border-neutral-300/60 dark:border-[#333538] text-[11px] text-neutral-600 dark:text-[#A1A1A1]">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
              <span>
                {providerStatus.geminiConfigured
                  ? 'Gemini Primary Active'
                  : providerStatus.groqConfigured
                  ? 'Groq Fallback Active'
                  : 'NVIDIA Active'}
              </span>
            </div>
          ) : (
            <div className="flex items-center space-x-1.5 px-2 py-0.5 rounded text-[11px] text-neutral-500">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
              <span>Multi-Provider Active</span>
            </div>
          )}
        </div>
      </header>

      {/* Main Workspace Body */}
      {hasMessages ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <MessageList
            messages={messages}
            isGenerating={isGenerating}
            errorMsg={errorMsg}
          />

          {/* Docked Bottom Composer during active conversation */}
          <div className="p-3 md:p-4 bg-gradient-to-t from-[#F9F9FA] dark:from-[#191A1C] via-[#F9F9FA]/90 dark:via-[#191A1C]/90 to-transparent shrink-0">
            <MessageComposer
              value={composerText}
              onChange={setComposerText}
              onSend={() => onSendMessage(composerText)}
              onStop={onStopGeneration}
              isGenerating={isGenerating}
              selectedModel={sessionModel}
              onSelectModel={onSelectModel}
            />
          </div>
        </div>
      ) : (
        <WelcomeScreen
          composerText={composerText}
          setComposerText={setComposerText}
          onSendMessage={onSendMessage}
          onStopGeneration={onStopGeneration}
          isGenerating={isGenerating}
          selectedModel={sessionModel}
          onSelectModel={onSelectModel}
        />
      )}
    </div>
  );
}
