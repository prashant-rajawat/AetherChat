/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  PanelLeftClose, 
  PanelLeftOpen,
  Pin,
  Archive,
  Edit2,
  Check,
  X,
  Home,
  Compass,
  Layers,
  Sparkles,
  MessageSquare
} from 'lucide-react';
import { Conversation } from '../types/index.js';
import { UserProfileMenu } from './UserProfileMenu.js';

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
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  onOpenSettings: () => void;
  onOpenAdmin: () => void;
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
  searchQuery,
  setSearchQuery,
  theme,
  setTheme,
  onOpenSettings,
  onOpenAdmin,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [filterView, setFilterView] = useState<'all' | 'pinned' | 'archived'>('all');

  // Keyboard shortcut: Cmd+K / Ctrl+K for New Chat
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onNewChat();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNewChat]);

  const filteredSessions = sessions.filter((s) => {
    const matchesQuery = s.title.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesQuery) return false;
    if (filterView === 'pinned') return s.isPinned;
    if (filterView === 'archived') return s.isArchived;
    return !s.isArchived;
  });

  if (!isOpen) {
    return (
      <aside 
        aria-label="Collapsed Sidebar" 
        className="hidden md:flex flex-col items-center py-3 px-2 w-16 border-r border-[#E5E5E8] dark:border-[#26282B] bg-[#F3F3F5] dark:bg-[#151618] justify-between h-full select-none"
      >
        <div className="flex flex-col items-center space-y-4">
          {/* Logo Glyph */}
          <button
            onClick={() => onNewChat()}
            title="AetherChat Home"
            className="h-9 w-9 rounded-xl flex items-center justify-center text-[#20B2AA] hover:bg-neutral-200 dark:hover:bg-[#202124] transition-colors"
          >
            <Sparkles className="h-5 w-5" />
          </button>

          <button
            onClick={onToggle}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="p-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-[#A1A1A1] dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-[#202124] transition-colors"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>

          <button
            onClick={() => onNewChat()}
            title="New Thread (⌘K)"
            aria-label="New Thread"
            className="p-2.5 rounded-xl border border-teal-500/40 text-[#20B2AA] hover:bg-teal-500/10 transition-colors"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="pb-2">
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
      className="w-64 md:w-72 border-r border-[#E5E5E8] dark:border-[#26282B] bg-[#F3F3F5] dark:bg-[#151618] flex flex-col h-full select-none transition-colors"
    >
      {/* Header with Logo and Brand */}
      <div className="px-4 py-3.5 flex items-center justify-between border-b border-[#E5E5E8] dark:border-[#26282B]/60">
        <div className="flex items-center space-x-2.5">
          <div className="h-7 w-7 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-[#20B2AA]">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold text-neutral-900 dark:text-[#F5F5F5] tracking-tight">
            AetherChat
          </span>
        </div>
        <button
          onClick={onToggle}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
          className="p-1.5 rounded-md text-neutral-500 hover:text-neutral-900 dark:text-[#A1A1A1] dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-[#202124] transition-colors"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* New Thread Button (Perplexity Style with ⌘ K shortcut) */}
      <div className="p-3">
        <button
          onClick={() => onNewChat()}
          className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl border border-teal-500/40 bg-teal-500/5 hover:bg-teal-500/10 text-neutral-900 dark:text-[#F5F5F5] font-medium text-xs transition-colors group shadow-xs"
        >
          <div className="flex items-center space-x-2">
            <Plus className="h-3.5 w-3.5 text-[#20B2AA] group-hover:scale-110 transition-transform" />
            <span>New Thread</span>
          </div>
          <span className="text-[10px] font-mono text-neutral-500 dark:text-[#777777] border border-neutral-300 dark:border-[#333538] px-1.5 py-0.5 rounded-md bg-neutral-100 dark:bg-[#202124]">
            ⌘ K
          </span>
        </button>
      </div>

      {/* Main Navigation Links */}
      <div className="px-3 pb-2 space-y-0.5">
        <button
          onClick={() => onNewChat()}
          className="w-full flex items-center space-x-2.5 px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-700 hover:text-neutral-950 dark:text-[#A1A1A1] dark:hover:text-[#F5F5F5] hover:bg-neutral-200/60 dark:hover:bg-[#202124] transition-colors text-left"
        >
          <Home className="h-3.5 w-3.5 text-neutral-500 dark:text-[#777777]" />
          <span>Home</span>
        </button>
        <button
          onClick={() => {
            setSearchQuery('');
            setFilterView('all');
          }}
          className={`w-full flex items-center space-x-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-left ${
            filterView === 'all' && !searchQuery
              ? 'text-neutral-950 dark:text-[#F5F5F5] bg-neutral-200/80 dark:bg-[#202124]'
              : 'text-neutral-700 hover:text-neutral-950 dark:text-[#A1A1A1] dark:hover:text-[#F5F5F5] hover:bg-neutral-200/60 dark:hover:bg-[#202124]'
          }`}
        >
          <Compass className="h-3.5 w-3.5 text-neutral-500 dark:text-[#777777]" />
          <span>Discover</span>
        </button>
        <button
          onClick={() => setFilterView(filterView === 'pinned' ? 'all' : 'pinned')}
          className={`w-full flex items-center space-x-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-left ${
            filterView === 'pinned'
              ? 'text-neutral-950 dark:text-[#F5F5F5] bg-neutral-200/80 dark:bg-[#202124]'
              : 'text-neutral-700 hover:text-neutral-950 dark:text-[#A1A1A1] dark:hover:text-[#F5F5F5] hover:bg-neutral-200/60 dark:hover:bg-[#202124]'
          }`}
        >
          <Pin className="h-3.5 w-3.5 text-neutral-500 dark:text-[#777777]" />
          <span>Pinned Threads</span>
        </button>
        <button
          onClick={() => setFilterView(filterView === 'archived' ? 'all' : 'archived')}
          className={`w-full flex items-center space-x-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-left ${
            filterView === 'archived'
              ? 'text-neutral-950 dark:text-[#F5F5F5] bg-neutral-200/80 dark:bg-[#202124]'
              : 'text-neutral-700 hover:text-neutral-950 dark:text-[#A1A1A1] dark:hover:text-[#F5F5F5] hover:bg-neutral-200/60 dark:hover:bg-[#202124]'
          }`}
        >
          <Archive className="h-3.5 w-3.5 text-neutral-500 dark:text-[#777777]" />
          <span>Library & Archive</span>
        </button>
      </div>

      {/* Divider */}
      <div className="mx-3 my-1 border-t border-[#E5E5E8] dark:border-[#26282B]" />

      {/* Search Input */}
      <div className="px-3 py-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-neutral-400 dark:text-[#777777]" />
          <input
            type="text"
            placeholder="Search threads..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-neutral-200/60 dark:bg-[#202124] border border-transparent dark:border-[#333538] text-xs text-neutral-900 dark:text-[#F5F5F5] placeholder-neutral-500 dark:placeholder-[#777777] focus:outline-none focus:border-teal-500/50 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-2 p-0.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-[#F5F5F5]"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation Thread History */}
      <div className="flex-1 overflow-y-auto px-3 py-1 space-y-0.5">
        <div className="px-2 py-1 text-[11px] font-medium text-neutral-500 dark:text-[#777777] flex items-center justify-between">
          <span>
            {filterView === 'pinned'
              ? 'Pinned'
              : filterView === 'archived'
              ? 'Archived'
              : 'Recent Threads'}
          </span>
          <span className="text-[10px] font-mono tabular-nums">{filteredSessions.length}</span>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="text-center py-6 px-3">
            <p className="text-xs text-neutral-500 dark:text-[#777777]">No threads found</p>
          </div>
        ) : (
          filteredSessions.map((session) => {
            const isActive = session.id === activeSessionId;
            const isEditing = editingId === session.id;

            return (
              <div
                key={session.id}
                onClick={() => {
                  if (!isEditing) onSelectSession(session.id);
                }}
                className={`group flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer text-xs transition-colors ${
                  isActive
                    ? 'bg-neutral-200 dark:bg-[#242629] text-neutral-900 dark:text-[#F5F5F5] font-medium'
                    : 'text-neutral-600 dark:text-[#A1A1A1] hover:text-neutral-900 dark:hover:text-[#F5F5F5] hover:bg-neutral-200/50 dark:hover:bg-[#202124]'
                }`}
              >
                <div className="flex items-center space-x-2 truncate flex-1 min-w-0">
                  {session.isPinned && (
                    <Pin className="h-3 w-3 text-[#20B2AA] shrink-0" />
                  )}
                  {isEditing ? (
                    <div className="flex items-center space-x-1 flex-1" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full px-2 py-0.5 bg-white dark:bg-[#151618] border border-teal-500 rounded text-xs text-neutral-900 dark:text-[#F5F5F5] focus:outline-none"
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
                        onClick={() => {
                          if (editTitle.trim()) onRenameSession(session.id, editTitle.trim());
                          setEditingId(null);
                        }}
                        className="p-0.5 text-teal-500 hover:text-teal-400"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-0.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-[#A1A1A1]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <span className="truncate">{session.title}</span>
                  )}
                </div>

                {!isEditing && (
                  <div className="opacity-0 group-hover:opacity-100 flex items-center space-x-1 transition-opacity shrink-0 ml-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onPinSession(session.id, !session.isPinned);
                      }}
                      title={session.isPinned ? 'Unpin thread' : 'Pin thread'}
                      className={`p-1 rounded hover:bg-neutral-300/60 dark:hover:bg-[#333538] transition-colors ${
                        session.isPinned ? 'text-[#20B2AA]' : 'text-neutral-400 dark:text-[#777777]'
                      }`}
                    >
                      <Pin className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(session.id);
                        setEditTitle(session.title);
                      }}
                      title="Rename thread"
                      className="p-1 rounded text-neutral-400 dark:text-[#777777] hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-300/60 dark:hover:bg-[#333538] transition-colors"
                    >
                      <Edit2 className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => onDeleteSession(session.id, e)}
                      title="Delete thread"
                      className="p-1 rounded text-neutral-400 dark:text-[#777777] hover:text-rose-500 hover:bg-neutral-300/60 dark:hover:bg-[#333538] transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* User Profile Footer */}
      <div className="p-3 border-t border-[#E5E5E8] dark:border-[#26282B]">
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
