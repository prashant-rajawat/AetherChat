/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Compass, Home, ShieldAlert } from 'lucide-react';
import { BrandLogo } from './BrandLogo.js';

interface NotFoundPageProps {
  onGoHome: () => void;
  onGoAllChats: () => void;
}

export function NotFoundPage({ onGoHome, onGoAllChats }: NotFoundPageProps) {
  return (
    <main aria-label="404 Not Found" className="min-h-screen w-full flex flex-col items-center justify-center bg-[#F7F7F4] dark:bg-[#161719] text-[#1C1D1F] dark:text-[#F2F2EF] px-4 font-sans select-none">
      <div className="w-full max-w-md mx-auto text-center space-y-6 p-8 rounded-2xl bg-[#EFEFEA] dark:bg-[#121315] border border-[#E2E2DB] dark:border-[#2A2D32] shadow-xl">
        {/* Brand Header */}
        <div className="flex justify-center mb-2">
          <BrandLogo size="md" />
        </div>

        {/* 404 Badge Icon */}
        <div className="relative mx-auto w-16 h-16 rounded-2xl bg-[#E4E4DC] dark:bg-[#1E2023] border border-[#D6D6CE] dark:border-[#2E3137] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF] shadow-xs">
          <ShieldAlert className="h-7 w-7" />
          <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#121315] text-[10px] font-mono font-bold tracking-wider">
            404
          </span>
        </div>

        {/* Copy */}
        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight text-[#1C1D1F] dark:text-[#F2F2EF]">
            Page not found
          </h1>
          <p className="text-xs text-[#5C5E64] dark:text-[#A1A5AC] max-w-sm mx-auto leading-relaxed">
            The page you&apos;re looking for may have moved or no longer exists.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onGoHome}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] dark:bg-[#2DD4BF] dark:hover:bg-[#14B8A6] text-white dark:text-[#121315] text-xs font-medium transition-colors shadow-xs cursor-pointer"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </button>
          <button
            type="button"
            onClick={onGoAllChats}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#D6D6CE] dark:border-[#2E3137] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] text-[#1C1D1F] dark:text-[#F2F2EF] text-xs font-medium transition-colors shadow-xs cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
            <span>Go to All Chats</span>
          </button>
        </div>
      </div>
    </main>
  );
}
