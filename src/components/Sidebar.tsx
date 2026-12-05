/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Search,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Archive,
  ArchiveRestore,
  Edit2,
  Check,
  X,
  Home,
  Compass,
  MoreHorizontal,
  Eraser,
} from 'lucide-react';
import { Conversation } from '../types/index.js';
import { UserProfileMenu } from './UserProfileMenu.js';
import { BrandLogo } from './BrandLogo.js';

export type SidebarFilterView = 'all' | 'pinned' | 'archived';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  sessions: Conversation[];
  activeSessionId: number | null;
  onNewChat: () => void;
  onSelectSession: (id: number) => void;
  onDeleteSession: (id: number, e?: React.MouseEvent) => void;
  onRenameSession: (id: number, newTitle: string) => void;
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
  isMobile?: boolean;
}

export function Sidebar({
  isOpen,
  onToggle,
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
  filterView: controlledFilterView,
  setFilterView: controlledSetFilterView,
  theme,
  setTheme,
  onOpenSettings,
  onOpenAdmin,
  isMobile = false,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [confirmClearId, setConfirmClearId] = useState<number | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [localFilterView, setLocalFilterView] = useState<SidebarFilterView>('all');
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const filterView = controlledFilterView ?? localFilterView;
  const setFilterView = controlledSetFilterView ?? setLocalFilterView;

  useEffect(() => {
    if (openMenuId === null) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId]);

  const queryMatches = (s: Conversation) =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase());

  const filteredSessions = sessions
    .filter((s) => {
      if (!queryMatches(s)) return false;
      if (filterView === 'pinned') return !s.isArchived && Boolean(s.isPinned);
      if (filterView === 'archived') return Boolean(s.isArchived);
      return !s.isArchived;
    })
    .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));

  const pinnedInAll = filterView === 'all' ? filteredSessions.filter((s) => Boolean(s.isPinned)) : [];
  const recentInAll = filterView === 'all' ? filteredSessions.filter((s) => !s.isPinned) : [];

  if (!isOpen) {
    return (
      <aside
        aria-label="Collapsed Sidebar"
        className="hidden md:flex flex-col items-center py-3.5 px-2 w-16 border-r border-[#E2E2DB] dark:border-[#2A2D32] bg-[#EFEFEA] dark:bg-[#121315] justify-between h-full select-none"
      >
        <div className="flex flex-col items-center space-y-3.5">
          <button
            type="button"
            onClick={() => onNewChat()}
            title="AetherChat Home"
            aria-label="AetherChat Home"
            className="rounded-lg p-1 hover:bg-[#E4E4DC] dark:hover:bg-[#1E2023] transition-colors cursor-pointer"
          >
            <BrandLogo size="sm" showWordmark={false} />
          </button>

          <button
            type="button"
            onClick={onToggle}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="p-2 rounded-lg text-[#5C5E64] hover:text-[#1C1D1F] dark:text-[#A1A5AC] dark:hover:text-[#F2F2EF] hover:bg-[#E4E4DC] dark:hover:bg-[#1E2023] transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onNewChat()}
            title="New Chat (⌘K / Ctrl+K)"
            aria-label="New Chat"
            className="p-2.5 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#D4D4CC] dark:border-[#2A2D32] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] text-[#0F766E] dark:text-[#2DD4BF] shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="pb-1">
          <UserProfileMenu
            theme={theme}
            setTheme={setTheme}
            onOpenSettings={onOpenSettings}
            onOpenAdmin={onOpenAdmin}
            compact={true}
          />
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Sidebar Navigation"
      className={`${
        isMobile ? 'w-full' : 'w-64 md:w-72 border-r border-[#E2E2DB] dark:border-[#2A2D32]'
      } bg-[#EFEFEA] dark:bg-[#121315] flex flex-col h-full select-none transition-colors`}
    >
      {/* Header with Original Brand Logo */}
      <div className="px-4 py-3.5 flex items-center justify-between border-b border-[#E2E2DB] dark:border-[#2A2D32]">
        <BrandLogo size="sm" />
        <button
          type="button"
          onClick={onToggle}
          title={isMobile ? 'Close navigation menu' : 'Collapse sidebar'}
          aria-label={isMobile ? 'Close navigation menu' : 'Collapse sidebar'}
          className="p-2 rounded-lg text-[#5C5E64] hover:text-[#1C1D1F] dark:text-[#A1A5AC] dark:hover:text-[#F2F2EF] hover:bg-[#E4E4DC] dark:hover:bg-[#1E2023] transition-colors cursor-pointer"
        >
          {isMobile ? <X className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      {/* Primary New Chat Button */}
      <div className={isMobile ? 'px-4 py-3' : 'p-3'}>
        <button
          type="button"
          onClick={() => {
            setFilterView('all');
            onNewChat();
          }}
          title="Start a new chat (⌘K / Ctrl+K)"
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#D6D6CE] dark:border-[#2E3137] hover:border-[#0F766E]/60 dark:hover:border-[#2DD4BF]/50 text-[#1C1D1F] dark:text-[#F2F2EF] font-medium text-xs transition-colors group shadow-xs cursor-pointer"
        >
          <div className="flex items-center space-x-2">
            <Plus className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF] transition-transform group-hover:scale-110" />
            <span>New Chat</span>
          </div>
          <kbd className="text-[10px] font-mono text-[#84878E] dark:text-[#72767E] border border-[#E2E2DB] dark:border-[#2A2D32] px-1.5 py-0.5 rounded bg-[#F7F7F4] dark:bg-[#161719]">
            ⌘ K
          </kbd>
        </button>
      </div>

      {/* Workspace Navigation Links */}
      <nav aria-label="Chat filters" className={isMobile ? 'px-4 pb-2 space-y-1' : 'px-3 pb-2 space-y-0.5'}>
        <button
          type="button"
          onClick={() => {
            setFilterView('all');
            onNewChat();
          }}
          title="Start a fresh thread"
          className="w-full flex items-center space-x-2.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#5C5E64] hover:text-[#1C1D1F] dark:text-[#A1A5AC] dark:hover:text-[#F2F2EF] hover:bg-[#E4E4DC]/70 dark:hover:bg-[#1E2023] transition-colors text-left cursor-pointer"
        >
          <Home className="h-3.5 w-3.5 text-[#84878E]" />
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setSearchQuery('');
            setFilterView('all');
          }}
          title="Show all recent threads"
          className={`w-full flex items-center space-x-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
            filterView === 'all' && !searchQuery
              ? 'text-[#1C1D1F] dark:text-[#F2F2EF] bg-[#E4E4DC] dark:bg-[#1E2023]'
              : 'text-[#5C5E64] hover:text-[#1C1D1F] dark:text-[#A1A5AC] dark:hover:text-[#F2F2EF] hover:bg-[#E4E4DC]/70 dark:hover:bg-[#1E2023]'
          }`}
        >
          <Compass className="h-3.5 w-3.5 text-[#84878E]" />
          <span>All Threads</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterView(filterView === 'pinned' ? 'all' : 'pinned')}
          title="Filter pinned threads"
          className={`w-full flex items-center space-x-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
            filterView === 'pinned'
              ? 'text-[#1C1D1F] dark:text-[#F2F2EF] bg-[#E4E4DC] dark:bg-[#1E2023]'
              : 'text-[#5C5E64] hover:text-[#1C1D1F] dark:text-[#A1A5AC] dark:hover:text-[#F2F2EF] hover:bg-[#E4E4DC]/70 dark:hover:bg-[#1E2023]'
          }`}
        >
          <Pin className="h-3.5 w-3.5 text-[#84878E]" />
          <span>Pinned Chats</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterView(filterView === 'archived' ? 'all' : 'archived')}
          title="View archived threads"
          className={`w-full flex items-center space-x-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
            filterView === 'archived'
              ? 'text-[#1C1D1F] dark:text-[#F2F2EF] bg-[#E4E4DC] dark:bg-[#1E2023]'
              : 'text-[#5C5E64] hover:text-[#1C1D1F] dark:text-[#A1A5AC] dark:hover:text-[#F2F2EF] hover:bg-[#E4E4DC]/70 dark:hover:bg-[#1E2023]'
          }`}
        >
          <Archive className="h-3.5 w-3.5 text-[#84878E]" />
          <span>Library & Archive</span>
        </button>
      </nav>

      {/* Hairline Divider */}
      <div className={`${isMobile ? 'mx-4' : 'mx-3'} my-1 border-t border-[#E2E2DB] dark:border-[#2A2D32]`} />

      {/* Search Input */}
      <div className={isMobile ? 'px-4 py-2.5' : 'px-3 py-2'}>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#84878E]" />
          <input
            type="text"
            placeholder="Search chats..."
            aria-label="Search chats"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-7 py-2 rounded-lg bg-[#FFFFFF]/85 dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] text-xs text-[#1C1D1F] dark:text-[#F2F2EF] placeholder-[#84878E] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#84878E] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation Thread History */}
      <div className={`flex-1 overflow-y-auto ${isMobile ? 'px-4 py-1.5' : 'px-3 py-1'} space-y-1`}>
        {(() => {
          const renderThreadRow = (session: Conversation) => {
            const isActive = session.id === activeSessionId;
            const isEditing = editingId === session.id;
            const isConfirmingDelete = confirmDeleteId === session.id;
            const isConfirmingClear = confirmClearId === session.id;
            const isMenuOpen = openMenuId === session.id;

            return (
              <div
                key={session.id}
                onClick={() => {
                  if (!isEditing && !isConfirmingDelete && !isConfirmingClear) {
                    setOpenMenuId(null);
                    onSelectSession(session.id);
                  }
                }}
                className={`relative group flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer text-xs transition-colors ${
                  isActive
                    ? 'bg-[#FFFFFF] dark:bg-[#25282C] text-[#1C1D1F] dark:text-[#F2F2EF] font-medium shadow-2xs border border-[#E2E2DB] dark:border-[#32353B]'
                    : 'text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] hover:bg-[#E4E4DC]/65 dark:hover:bg-[#1E2023] border border-transparent'
                }`}
              >
                <div className="flex items-center space-x-2 truncate flex-1 min-w-0">
                  {session.isPinned && (
                    <Pin className="h-3 w-3 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
                  )}
                  {isEditing ? (
                    <div className="flex items-center space-x-1 flex-1" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        aria-label="Edit thread title"
                        className="w-full px-2 py-0.5 bg-[#FFFFFF] dark:bg-[#161719] border border-[#0F766E] dark:border-[#2DD4BF] rounded text-xs text-[#1C1D1F] dark:text-[#F2F2EF] focus:outline-none"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            if (editTitle.trim()) {
                              onRenameSession(session.id, editTitle.trim());
                            }
                            setEditingId(null);
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                      />
                      <button
                        type="button"
                        aria-label="Save title"
                        onClick={() => {
                          if (editTitle.trim()) onRenameSession(session.id, editTitle.trim());
                          setEditingId(null);
                        }}
                        className="p-0.5 text-[#0F766E] dark:text-[#2DD4BF] hover:opacity-80 cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel rename"
                        onClick={() => setEditingId(null)}
                        className="p-0.5 text-[#84878E] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : isConfirmingClear ? (
                    <div
                      className="flex items-center justify-between w-full gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-[11px] text-amber-600 dark:text-amber-400 truncate">
                        Clear messages?
                      </span>
                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmClearId(null);
                            onClearSessionMessages?.(session.id);
                          }}
                          className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-medium cursor-pointer"
                        >
                          Clear
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearId(null)}
                          className="px-2 py-0.5 rounded bg-[#E4E4DC] dark:bg-[#2A2D32] text-[#1C1D1F] dark:text-[#E2E2DE] text-[10px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : isConfirmingDelete ? (
                    <div
                      className="flex items-center justify-between w-full gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-[11px] text-rose-600 dark:text-rose-400 truncate">
                        Delete thread?
                      </span>
                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            setConfirmDeleteId(null);
                            onDeleteSession(session.id, e);
                          }}
                          className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-medium cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-0.5 rounded bg-[#E4E4DC] dark:bg-[#2A2D32] text-[#1C1D1F] dark:text-[#E2E2DE] text-[10px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <span className="truncate">{session.title}</span>
                  )}
                </div>

                {!isEditing && !isConfirmingDelete && !isConfirmingClear && (
                  <div
                    className="relative shrink-0 ml-1"
                    ref={isMenuOpen ? menuContainerRef : undefined}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenMenuId(isMenuOpen ? null : session.id)}
                      title="Thread actions"
                      aria-label={`Thread actions for ${session.title}`}
                      aria-haspopup="menu"
                      aria-expanded={isMenuOpen}
                      className={`p-1 rounded-md transition-colors cursor-pointer ${
                        isMenuOpen
                          ? 'bg-[#E4E4DC] dark:bg-[#32353B] text-[#1C1D1F] dark:text-[#F2F2EF] opacity-100'
                          : 'opacity-85 md:opacity-60 md:group-hover:opacity-100 focus:opacity-100 text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] hover:bg-[#E4E4DC] dark:hover:bg-[#2A2D32]'
                      }`}
                    >
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </button>

                    {isMenuOpen && (
                      <div
                        role="menu"
                        aria-label={`Actions for ${session.title}`}
                        className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] shadow-lg py-1 z-50 animate-fadeIn text-[#1C1D1F] dark:text-[#F2F2EF]"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onPinSession(session.id, !session.isPinned);
                          }}
                          className="w-full flex items-center space-x-2 px-3 py-1.5 text-xs hover:bg-[#F1F1EC] dark:hover:bg-[#25282C] transition-colors cursor-pointer text-left"
                        >
                          <Pin
                            className={`h-3.5 w-3.5 ${
                              session.isPinned ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#84878E]'
                            }`}
                          />
                          <span>{session.isPinned ? 'Unpin thread' : 'Pin thread'}</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            setConfirmDeleteId(null);
                            setEditingId(session.id);
                            setEditTitle(session.title);
                          }}
                          className="w-full flex items-center space-x-2 px-3 py-1.5 text-xs hover:bg-[#F1F1EC] dark:hover:bg-[#25282C] transition-colors cursor-pointer text-left"
                        >
                          <Edit2 className="h-3.5 w-3.5 text-[#84878E]" />
                          <span>Rename</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onArchiveSession(session.id, !session.isArchived);
                          }}
                          className="w-full flex items-center space-x-2 px-3 py-1.5 text-xs hover:bg-[#F1F1EC] dark:hover:bg-[#25282C] transition-colors cursor-pointer text-left"
                        >
                          {session.isArchived ? (
                            <>
                              <ArchiveRestore className="h-3.5 w-3.5 text-[#84878E]" />
                              <span>Restore from archive</span>
                            </>
                          ) : (
                            <>
                              <Archive className="h-3.5 w-3.5 text-[#84878E]" />
                              <span>Archive</span>
                            </>
                          )}
                        </button>

                          {onClearSessionMessages && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenMenuId(null);
                                setEditingId(null);
                                setConfirmDeleteId(null);
                                setConfirmClearId(session.id);
                              }}
                              className="w-full flex items-center space-x-2 px-3 py-1.5 text-xs hover:bg-[#F1F1EC] dark:hover:bg-[#25282C] transition-colors cursor-pointer text-left"
                            >
                              <Eraser className="h-3.5 w-3.5 text-[#84878E]" />
                              <span>Clear messages</span>
                            </button>
                          )}

                          <div className="my-1 border-t border-[#E2E2DB] dark:border-[#2A2D32]" />

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            setEditingId(null);
                            setConfirmClearId(null);
                            setConfirmDeleteId(session.id);
                          }}
                          className="w-full flex items-center space-x-2 px-3 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer text-left"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          };

          if (filterView === 'archived' && filteredSessions.length === 0) {
            return (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center my-auto">
                <div className="w-12 h-12 rounded-2xl bg-[#E4E4DC] dark:bg-[#1E2023] border border-[#D6D6CE] dark:border-[#2E3137] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF] mb-3 shadow-xs">
                  <Archive className="h-5 w-5" />
                </div>
                <h3 className="text-xs font-semibold text-[#1C1D1F] dark:text-[#F2F2EF] mb-1">
                  Your archive is empty
                </h3>
                <p className="text-[11px] text-[#5C5E64] dark:text-[#A1A5AC] max-w-[200px] mb-4 leading-relaxed">
                  Conversations you archive will appear here. You can restore them whenever you need.
                </p>
                <button
                  type="button"
                  onClick={() => setFilterView('all')}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] dark:bg-[#2DD4BF] dark:hover:bg-[#14B8A6] text-white dark:text-[#121315] text-xs font-medium transition-colors shadow-xs cursor-pointer"
                >
                  Back to All Chats
                </button>
              </div>
            );
          }

          if (filteredSessions.length === 0) {
            return (
              <>
                <div className="px-2 py-1 text-[11px] font-medium text-[#84878E] flex items-center justify-between">
                  <span>
                    {filterView === 'pinned'
                      ? 'Pinned Chats'
                      : filterView === 'archived'
                      ? 'Archived'
                      : 'Recent Chats'}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums">0</span>
                </div>
                <div className="text-center py-6 px-3">
                  <p className="text-xs text-[#84878E]">No chats found</p>
                </div>
              </>
            );
          }

          if (filterView === 'all') {
            return (
              <>
                {pinnedInAll.length > 0 && (
                  <div className="space-y-0.5 pb-1">
                    <div className="px-2 py-1 text-[11px] font-medium text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-between">
                      <span>Pinned Chats</span>
                      <span className="text-[10px] font-mono tabular-nums">{pinnedInAll.length}</span>
                    </div>
                    {pinnedInAll.map(renderThreadRow)}
                  </div>
                )}

                {recentInAll.length > 0 && (
                  <div className="space-y-0.5">
                    <div className="px-2 py-1 text-[11px] font-medium text-[#84878E] flex items-center justify-between">
                      <span>Recent Chats</span>
                      <span className="text-[10px] font-mono tabular-nums">{recentInAll.length}</span>
                    </div>
                    {recentInAll.map(renderThreadRow)}
                  </div>
                )}
              </>
            );
          }

          return (
            <div className="space-y-0.5">
              <div className="px-2 py-1 text-[11px] font-medium text-[#84878E] flex items-center justify-between">
                <span>{filterView === 'pinned' ? 'Pinned Chats' : 'Archived'}</span>
                <span className="text-[10px] font-mono tabular-nums">{filteredSessions.length}</span>
              </div>
              {filteredSessions.map(renderThreadRow)}
            </div>
          );
        })()}
      </div>

      {/* User Profile Footer */}
      <div
        className={`${
          isMobile ? 'px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]' : 'p-3'
        } border-t border-[#E2E2DB] dark:border-[#2A2D32]`}
      >
        <UserProfileMenu
          theme={theme}
          setTheme={setTheme}
          onOpenSettings={onOpenSettings}
          onOpenAdmin={onOpenAdmin}
        />
      </div>
    </aside>
  );
}
