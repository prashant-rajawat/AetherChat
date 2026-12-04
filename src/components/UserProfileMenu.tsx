/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { User, Settings, LogOut, ChevronUp, Shield, Sun, Moon, Monitor } from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';

interface UserProfileMenuProps {
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  onOpenSettings: () => void;
  onOpenAdmin?: () => void;
  compact?: boolean;
}

export function UserProfileMenu({ theme, setTheme, onOpenSettings, onOpenAdmin, compact = false }: UserProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useAuth();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initials = user?.name ? user.name.slice(0, 2).toUpperCase() : 'AC';

  return (
    <div className="relative" ref={menuRef}>
      {isOpen && (
        <div className="absolute bottom-full left-0 mb-2 w-60 bg-white dark:bg-[#202124] border border-[#E5E5E8] dark:border-[#333538] rounded-xl shadow-xl p-1.5 space-y-1 z-50 animate-fadeIn text-neutral-900 dark:text-[#F5F5F5]">
          <div className="px-3 py-2 border-b border-[#E5E5E8] dark:border-[#333538]/80">
            <p className="text-xs font-semibold text-neutral-900 dark:text-[#F5F5F5] truncate">{user?.name || 'User'}</p>
            <p className="text-[11px] text-neutral-500 dark:text-[#777777] truncate font-mono">{user?.email || ''}</p>
          </div>

          {/* Theme Quick Toggle */}
          <div className="px-2.5 py-1.5 flex items-center justify-between">
            <span className="text-xs text-neutral-600 dark:text-[#A1A1A1]">Appearance</span>
            <div className="flex items-center space-x-0.5 bg-neutral-100 dark:bg-[#151618] p-0.5 rounded-lg border border-neutral-200 dark:border-[#333538]">
              <button
                onClick={() => setTheme('light')}
                title="Light"
                aria-label="Light"
                className={`p-1 rounded text-xs transition-colors ${
                  theme === 'light'
                    ? 'bg-white dark:bg-[#202124] text-neutral-900 dark:text-white shadow-xs'
                    : 'text-neutral-500 dark:text-[#777777] hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <Sun className="h-3 w-3" />
              </button>
              <button
                onClick={() => setTheme('dark')}
                title="Dark"
                aria-label="Dark"
                className={`p-1 rounded text-xs transition-colors ${
                  theme === 'dark'
                    ? 'bg-neutral-800 text-white shadow-xs'
                    : 'text-neutral-500 dark:text-[#777777] hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <Moon className="h-3 w-3" />
              </button>
              <button
                onClick={() => setTheme('system')}
                title="System"
                aria-label="System"
                className={`p-1 rounded text-xs transition-colors ${
                  theme === 'system'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-neutral-500 dark:text-[#777777] hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <Monitor className="h-3 w-3" />
              </button>
            </div>
          </div>

          {user?.role === 'admin' && onOpenAdmin && (
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenAdmin();
              }}
              className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-teal-600 dark:text-[#20B2AA] hover:bg-neutral-100 dark:hover:bg-[#242629] transition-colors"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Admin Management</span>
            </button>
          )}

          <button
            onClick={() => {
              setIsOpen(false);
              onOpenSettings();
            }}
            className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-[#A1A1A1] hover:text-neutral-950 dark:hover:text-[#F5F5F5] hover:bg-neutral-100 dark:hover:bg-[#242629] transition-colors"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Settings</span>
          </button>

          <div className="border-t border-[#E5E5E8] dark:border-[#333538]/60 my-0.5" />

          <button
            onClick={async () => {
              setIsOpen(false);
              await logout();
            }}
            className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      )}

      {compact ? (
        <button
          onClick={() => setIsOpen(!isOpen)}
          title={user?.name || 'User Profile'}
          className="h-8 w-8 rounded-lg bg-neutral-200 dark:bg-[#202124] border border-neutral-300 dark:border-[#333538] text-neutral-800 dark:text-[#F5F5F5] flex items-center justify-center font-medium text-xs hover:border-teal-500/50 transition-colors"
        >
          {initials}
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl bg-neutral-100 dark:bg-[#191A1C] border border-[#E5E5E8] dark:border-[#26282B] hover:bg-neutral-200/60 dark:hover:bg-[#202124] transition-colors"
        >
          <div className="flex items-center space-x-2.5 truncate">
            <div className="h-7 w-7 rounded-lg bg-neutral-200 dark:bg-[#242629] border border-neutral-300 dark:border-[#333538] text-neutral-800 dark:text-[#F5F5F5] flex items-center justify-center font-medium text-xs shrink-0">
              {initials}
            </div>
            <div className="text-left truncate">
              <p className="text-xs font-medium text-neutral-900 dark:text-[#F5F5F5] truncate">{user?.name || 'User'}</p>
              <p className="text-[10px] text-neutral-500 dark:text-[#777777] font-mono truncate">{user?.email || 'Active'}</p>
            </div>
          </div>
          <ChevronUp className={`h-3.5 w-3.5 text-neutral-400 dark:text-[#777777] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      )}
    </div>
  );
}
