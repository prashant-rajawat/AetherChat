/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { AppLayout } from './components/AppLayout.js';
import { AuthPage } from './components/AuthPage.js';
import { Bot } from 'lucide-react';

function MainRouter() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-950 text-slate-100 space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-indigo-600 flex items-center justify-center animate-pulse shadow-xl shadow-indigo-600/30">
          <Bot className="h-6 w-6 text-white" />
        </div>
        <p className="text-xs font-mono text-slate-400">Loading AetherChat Workspace...</p>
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
