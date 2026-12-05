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
    filterView,
    setFilterView,
    composerText,
    setComposerText,
    selectedModel,
    changeModel,
    isGenerating,
    providerStatusInfo,
    errorMsg,
    clearError,
    actionNotice,
    createNewChat,
    selectSession,
    deleteSession,
    renameSession,
    pinSession,
    archiveSession,
    clearSessionMessages,
    applyDefaultModel,
    sendMessage,
    regenerateMessage,
    retryLastFailed,
    stopGeneration,
  } = useChatUI();

  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  const handleThemeChange = (nextTheme: 'light' | 'dark' | 'system') => {
    setTheme(nextTheme);
    if (user) {
      fetch('/api/users/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: nextTheme }),
        credentials: 'include',
      }).catch(() => {});
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F7F7F4] dark:bg-[#161719] text-[#1C1D1F] dark:text-[#F2F2EF] font-sans selection:bg-[#0F766E]/15 dark:selection:bg-[#2DD4BF]/25 selection:text-[#0F766E] dark:selection:text-[#99F6E4]">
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
          onClearSessionMessages={clearSessionMessages}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filterView={filterView}
          setFilterView={setFilterView}
          theme={theme}
          setTheme={handleThemeChange}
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
        onClearSessionMessages={clearSessionMessages}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filterView={filterView}
        setFilterView={setFilterView}
        theme={theme}
        setTheme={handleThemeChange}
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
        onRegenerate={regenerateMessage}
        onRetry={retryLastFailed}
        onStopGeneration={stopGeneration}
        isGenerating={isGenerating}
        providerStatusInfo={providerStatusInfo}
        errorMsg={errorMsg}
        onClearError={clearError}
        actionNotice={actionNotice}
        selectedModel={selectedModel}
        onSelectModel={changeModel}
      />

      {/* Settings Modal */}
      <SettingsDialog
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        theme={theme}
        setTheme={handleThemeChange}
        onPreferencesSaved={({ defaultModel }) => applyDefaultModel(defaultModel)}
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
