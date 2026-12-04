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
    <div className="flex items-center space-x-0.5 bg-neutral-200/80 dark:bg-[#151618] p-0.5 rounded-lg border border-neutral-300/80 dark:border-[#333538]">
      <button
        type="button"
        onClick={() => setTheme('light')}
        title="Light Mode"
        aria-label="Light Mode"
        className={`p-1.5 rounded-md text-xs font-medium transition-colors ${
          theme === 'light'
            ? 'bg-white text-neutral-900 shadow-xs'
            : 'text-neutral-500 dark:text-[#777777] hover:text-neutral-900 dark:hover:text-white'
        }`}
      >
        <Sun className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        title="Dark Mode"
        aria-label="Dark Mode"
        className={`p-1.5 rounded-md text-xs font-medium transition-colors ${
          theme === 'dark'
            ? 'bg-[#242629] text-white shadow-xs'
            : 'text-neutral-500 dark:text-[#777777] hover:text-neutral-900 dark:hover:text-white'
        }`}
      >
        <Moon className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => setTheme('system')}
        title="System Theme"
        aria-label="System Theme"
        className={`p-1.5 rounded-md text-xs font-medium transition-colors ${
          theme === 'system'
            ? 'bg-[#20B2AA] text-black font-semibold shadow-xs'
            : 'text-neutral-500 dark:text-[#777777] hover:text-neutral-900 dark:hover:text-white'
        }`}
      >
        <Monitor className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
