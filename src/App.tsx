/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { AppLayout } from './components/AppLayout.js';
import { AuthPage } from './components/AuthPage.js';
import { Sparkles } from 'lucide-react';

function MainRouter() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#191A1C] text-[#F5F5F5] space-y-3 font-sans">
        <div className="h-10 w-10 rounded-xl bg-teal-500/10 border border-teal-500/30 text-[#20B2AA] flex items-center justify-center animate-pulse">
          <Sparkles className="h-5 w-5" />
        </div>
        <p className="text-xs font-mono text-[#777777]">Initializing AetherChat Workspace...</p>
      </div>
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
