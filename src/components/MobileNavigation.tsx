/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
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
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      const frame = requestAnimationFrame(() => {
        setIsVisible(true);
      });
      return () => cancelAnimationFrame(frame);
    }

    setIsVisible(false);
    const timer = setTimeout(() => {
      setShouldRender(false);
    }, 220);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!shouldRender) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation drawer"
      className={`fixed inset-0 z-50 flex md:hidden transition-opacity duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        isVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
      />

      {/* Sliding Drawer Panel */}
      <div
        className={`relative z-10 w-[min(20rem,86vw)] h-full bg-[#EFEFEA] dark:bg-[#121315] border-r border-[#E2E2DB] dark:border-[#2A2D32] flex flex-col shadow-2xl transform transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
          isVisible ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar
          isOpen={true}
          isMobile={true}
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
    </div>
  );
}
