/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';

interface ThemeToggleProps {
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
}

export function ThemeToggle({ theme, setTheme }: ThemeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Theme preference"
      className="inline-flex items-center space-x-0.5 bg-[#EFEFEA] dark:bg-[#121315] p-0.5 rounded-lg border border-[#E2E2DB] dark:border-[#2A2D32]"
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        title="Light Mode"
        aria-label="Light Mode"
        aria-pressed={theme === 'light'}
        className={`p-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
          theme === 'light'
            ? 'bg-[#FFFFFF] text-[#1C1D1F] shadow-xs'
            : 'text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
        }`}
      >
        <Sun className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        title="Dark Mode"
        aria-label="Dark Mode"
        aria-pressed={theme === 'dark'}
        className={`p-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
          theme === 'dark'
            ? 'bg-[#25282C] text-[#F2F2EF] shadow-xs'
            : 'text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
        }`}
      >
        <Moon className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => setTheme('system')}
        title="System Theme"
        aria-label="System Theme"
        aria-pressed={theme === 'system'}
        className={`p-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
          theme === 'system'
            ? 'bg-[#0F766E] dark:bg-[#20B2AA] text-white dark:text-[#0B1313] shadow-xs'
            : 'text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
        }`}
      >
        <Monitor className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
