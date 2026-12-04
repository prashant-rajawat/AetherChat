/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useChatUI } from '../hooks/useChatUI.js';
import { useTheme } from '../hooks/useTheme.js';
import { useAuth } from '../context/AuthContext.js';
import { Sidebar } from './Sidebar.js';
import { ChatWorkspace } from './ChatWorkspace.js';
import { MobileNavigation } from './MobileNavigation.js';
import { SettingsDialog } from './SettingsDialog.js';
import { AdminDashboard } from './AdminDashboard.js';

export function AppLayout() {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const {
    sessions,
    activeSession,
    activeSessionId,
    messages,
    isSidebarOpen,
    setIsSidebarOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    searchQuery,
    setSearchQuery,
    composerText,
    setComposerText,
    selectedModel,
    changeModel,
    isGenerating,
    errorMsg,
    createNewChat,
    selectSession,
    deleteSession,
    renameSession,
    pinSession,
    archiveSession,
    sendMessage,
    stopGeneration,
  } = useChatUI();

  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F9F9FA] dark:bg-[#191A1C] text-neutral-900 dark:text-[#F5F5F5] font-sans selection:bg-teal-500/30 selection:text-teal-200">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex h-full shrink-0">
        <Sidebar
          isOpen={isSidebarOpen}
          onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
          sessions={sessions}
          activeSessionId={activeSessionId}
          onNewChat={() => createNewChat()}
          onSelectSession={selectSession}
          onDeleteSession={deleteSession}
          onRenameSession={renameSession}
          onPinSession={pinSession}
          onArchiveSession={archiveSession}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          theme={theme}
          setTheme={setTheme}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenAdmin={() => setIsAdminOpen(true)}
        />
      </div>

      {/* Mobile Drawer Navigation */}
      <MobileNavigation
        isOpen={isMobileNavOpen}
        onClose={() => setIsMobileNavOpen(false)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onNewChat={() => createNewChat()}
        onSelectSession={selectSession}
        onDeleteSession={deleteSession}
        onRenameSession={renameSession}
        onPinSession={pinSession}
        onArchiveSession={archiveSession}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        theme={theme}
        setTheme={setTheme}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenAdmin={() => setIsAdminOpen(true)}
      />

      {/* Main Chat Workspace */}
      <ChatWorkspace
        session={activeSession}
        messages={messages}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onOpenMobileNav={() => setIsMobileNavOpen(true)}
        composerText={composerText}
        setComposerText={setComposerText}
        onSendMessage={sendMessage}
        onStopGeneration={stopGeneration}
        isGenerating={isGenerating}
        errorMsg={errorMsg}
        selectedModel={selectedModel}
        onSelectModel={changeModel}
      />

      {/* Settings Modal */}
      <SettingsDialog
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        theme={theme}
        setTheme={setTheme}
      />

      {/* Admin Dashboard Modal */}
      <AdminDashboard
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        currentUser={user}
      />
    </div>
  );
}
