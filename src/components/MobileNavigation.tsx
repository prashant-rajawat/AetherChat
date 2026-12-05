/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sidebar, SidebarFilterView } from './Sidebar.js';
import { Conversation } from '../types/index.js';

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: Conversation[];
  activeSessionId: number | null;
  onNewChat: () => void;
  onSelectSession: (id: number) => void;
  onDeleteSession: (id: number, e?: React.MouseEvent) => void;
  onRenameSession: (id: number, title: string) => void;
  onPinSession: (id: number, isPinned: boolean) => void;
  onArchiveSession: (id: number, isArchived: boolean) => void;
  onClearSessionMessages?: (id: number) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filterView?: SidebarFilterView;
  setFilterView?: (view: SidebarFilterView) => void;
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  onOpenSettings: () => void;
  onOpenAdmin: () => void;
}

export function MobileNavigation({
  isOpen,
  onClose,
  sessions,
  activeSessionId,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  onRenameSession,
  onPinSession,
  onArchiveSession,
  onClearSessionMessages,
  searchQuery,
  setSearchQuery,
  filterView,
  setFilterView,
  theme,
  setTheme,
  onOpenSettings,
  onOpenAdmin,
}: MobileNavigationProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex md:hidden bg-black/50 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-72 max-w-[85vw] h-full bg-[#EFEFEA] dark:bg-[#121315] flex flex-col shadow-2xl">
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
          onRenameSession={onRenameSession}
          onPinSession={onPinSession}
          onArchiveSession={onArchiveSession}
          onClearSessionMessages={onClearSessionMessages}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filterView={filterView}
          setFilterView={setFilterView}
          theme={theme}
          setTheme={setTheme}
          onOpenSettings={() => {
            onOpenSettings();
            onClose();
          }}
          onOpenAdmin={() => {
            onOpenAdmin();
            onClose();
          }}
        />
      </div>
      <div className="flex-1" onClick={onClose} />
    </div>
  );
}
