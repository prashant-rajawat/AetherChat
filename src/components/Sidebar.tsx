/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Bot, 
  Plus, 
  Search, 
  MessageSquare, 
  Trash2, 
  PanelLeftClose, 
  PanelLeftOpen,
  Pin,
  Archive,
  Edit2,
  Check,
  X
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

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) {
    return (
      <aside aria-label="Collapsed Sidebar" className="hidden md:flex flex-col items-center py-4 px-2 w-16 border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80">
        <button
          onClick={onToggle}
          title="Expand sidebar"
          aria-label="Expand sidebar"
          className="p-2.5 rounded-xl text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 transition-all mb-4"
        >
          <PanelLeftOpen className="h-5 w-5" />
        </button>
        <button
          onClick={onNewChat}
          title="New Chat"
          aria-label="New Chat"
          className="p-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 shadow-md shadow-indigo-600/20 transition-all"
        >
          <Plus className="h-5 w-5" />
        </button>
      </aside>
    );
  }

  return (
    <aside aria-label="Sidebar Navigation" className="w-72 md:w-80 border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/90 flex flex-col h-full select-none transition-all">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">AetherChat</h1>
            <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono font-medium">Multi-Provider AI</p>
          </div>
        </div>
        <button
          onClick={onToggle}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
          className="p-2 rounded-xl text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-all"
        >
          <PanelLeftClose className="h-5 w-5" />
        </button>
      </div>

      {/* New Chat Button */}
      <div className="p-4">
        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-lg shadow-indigo-600/25 transition-all"
        >
          <Plus className="h-4 w-4" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="px-4 pb-2">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          />
        </div>
      </div>

      {/* Conversation List / Empty State */}
      <div className="flex-1 overflow-y-auto px-4 py-2 space-y-1">
        <div className="px-2 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">
          Conversations
        </div>

        {filteredSessions.length === 0 ? (
          <div className="text-center py-8 px-4 space-y-2">
            <div className="h-10 w-10 mx-auto rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <MessageSquare className="h-5 w-5" />
            </div>
            <p className="text-xs text-slate-500 font-medium">No conversations found</p>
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
                className={`group flex items-center justify-between p-3 rounded-2xl cursor-pointer text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-600/10 dark:bg-indigo-600/20 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center space-x-3 truncate flex-1">
                  <MessageSquare className={`h-4 w-4 shrink-0 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
                  {isEditing ? (
                    <div className="flex items-center space-x-1 flex-1" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-indigo-500 rounded text-xs text-slate-900 dark:text-white focus:outline-none"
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
                        className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-1 text-slate-400 hover:bg-slate-500/10 rounded"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="truncate">{session.title}</span>
                  )}
                </div>

                {!isEditing && (
                  <div className="opacity-0 group-hover:opacity-100 flex items-center space-x-1 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onPinSession(session.id, !session.isPinned);
                      }}
                      title={session.isPinned ? 'Unpin chat' : 'Pin chat'}
                      className={`p-1.5 rounded-lg hover:bg-slate-300/50 dark:hover:bg-slate-800 transition-all ${
                        session.isPinned ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(session.id);
                        setEditTitle(session.title);
                      }}
                      title="Rename chat"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-slate-300/50 dark:hover:bg-slate-800 transition-all"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={(e) => onDeleteSession(session.id, e)}
                      title="Delete chat"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-300/50 dark:hover:bg-slate-800 transition-all"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer User Profile */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800">
        <UserProfileMenu theme={theme} setTheme={setTheme} onOpenSettings={onOpenSettings} onOpenAdmin={onOpenAdmin} />
      </div>
    </aside>
  );
}
