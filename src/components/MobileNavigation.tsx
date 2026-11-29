/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sidebar } from './Sidebar.js';
import { Conversation } from '../types/index.js';

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: Conversation[];
  activeSessionId: number | null;
  onNewChat: () => void;
  onSelectSession: (id: number) => void;
  onDeleteSession: (id: number, e?: React.MouseEvent) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  onOpenSettings: () => void;
}

export function MobileNavigation({
  isOpen,
  onClose,
  sessions,
  activeSessionId,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  searchQuery,
  setSearchQuery,
  theme,
  setTheme,
  onOpenSettings,
}: MobileNavigationProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex md:hidden bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-80 max-w-full h-full bg-slate-50 dark:bg-slate-950 flex flex-col shadow-2xl">
        <Sidebar
          isOpen={true}
          onToggle={onClose}
          sessions={sessions}
          activeSessionId={activeSessionId}
          onNewChat={() => {
            onNewChat();
            onClose();
          }}
          onSelectSession={(id) => {
            onSelectSession(id);
            onClose();
          }}
          onDeleteSession={onDeleteSession}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          theme={theme}
          setTheme={setTheme}
          onOpenSettings={() => {
            onOpenSettings();
            onClose();
          }}
        />
      </div>
      <div className="flex-1" onClick={onClose} />
    </div>
  );
}
