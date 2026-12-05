/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { AppLayout } from './components/AppLayout.js';
import { AuthPage } from './components/AuthPage.js';
import { BrandLogo } from './components/BrandLogo.js';
import { NotFoundPage } from './components/NotFoundPage.js';

function MainRouter() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#F7F7F4] dark:bg-[#161719] text-[#1C1D1F] dark:text-[#F2F2EF] space-y-3 font-sans">
        <BrandLogo size="lg" showWordmark={false} />
        <p className="text-xs text-[#5C5E64] dark:text-[#A1A5AC]">Loading workspace...</p>
      </div>
    );
  }

  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const validPaths = ['/', '/archive', '/index.html', ''];
  const isInvalidRoute = !validPaths.includes(pathname);

  if (isInvalidRoute) {
    return (
      <NotFoundPage
        onGoHome={() => {
          window.history.pushState({}, '', '/');
          window.location.reload();
        }}
        onGoAllChats={() => {
          window.history.pushState({}, '', '/');
          window.location.reload();
        }}
      />
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return <AppLayout />;
}

export default function App() {
  return (
    <AuthProvider>
      <MainRouter />
    </AuthProvider>
  );
}
