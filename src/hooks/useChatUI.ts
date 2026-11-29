/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';

export interface LocalMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: string;
}

export interface LocalSession {
  id: string;
  title: string;
  model: string;
  messages: LocalMessage[];
  createdAt: string;
}

export function useChatUI() {
  const [sessions, setSessions] = useState<LocalSession[]>([
    {
      id: 'session-1',
      title: 'General Chat',
      model: 'gemini-2.5-flash',
      messages: [],
      createdAt: new Date().toISOString(),
    },
  ]);
  const [activeSessionId, setActiveSessionId] = useState<string>('session-1');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState<boolean>(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [composerText, setComposerText] = useState<string>('');

  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];

  const createNewChat = () => {
    const newSession: LocalSession = {
      id: `session-${Date.now()}`,
      title: 'New Chat',
      model: 'gemini-2.5-flash',
      messages: [],
      createdAt: new Date().toISOString(),
    };
    setSessions([newSession, ...sessions]);
    setActiveSessionId(newSession.id);
    setComposerText('');
  };

  const selectSession = (id: string) => {
    setActiveSessionId(id);
    setComposerText('');
  };

  const deleteSession = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updated = sessions.filter((s) => s.id !== id);
    if (updated.length === 0) {
      const fresh: LocalSession = {
        id: `session-${Date.now()}`,
        title: 'New Chat',
        model: 'gemini-2.5-flash',
        messages: [],
        createdAt: new Date().toISOString(),
      };
      setSessions([fresh]);
      setActiveSessionId(fresh.id);
    } else {
      setSessions(updated);
      if (activeSessionId === id) {
        setActiveSessionId(updated[0].id);
      }
    }
  };

  const sendMessage = (content: string) => {
    if (!content.trim()) return;

    const userMessage: LocalMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: content.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id === activeSessionId) {
          const title = s.messages.length === 0 ? content.slice(0, 32) + '...' : s.title;
          return {
            ...s,
            title,
            messages: [...s.messages, userMessage],
          };
        }
        return s;
      })
    );
    setComposerText('');
  };

  return {
    sessions,
    activeSession,
    activeSessionId,
    isSidebarOpen,
    setIsSidebarOpen,
    isRightPanelOpen,
    setIsRightPanelOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    searchQuery,
    setSearchQuery,
    composerText,
    setComposerText,
    createNewChat,
    selectSession,
    deleteSession,
    sendMessage,
  };
}
