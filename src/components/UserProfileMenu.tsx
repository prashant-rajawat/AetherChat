/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Settings, LogOut, ChevronUp, Shield, Sun, Moon, Monitor } from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';

interface UserProfileMenuProps {
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  onOpenSettings: () => void;
  onOpenAdmin?: () => void;
  compact?: boolean;
}

export function UserProfileMenu({
  theme,
  setTheme,
  onOpenSettings,
  onOpenAdmin,
  compact = false,
}: UserProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useAuth();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const initials = user?.name ? user.name.slice(0, 2).toUpperCase() : 'AC';

  return (
    <div className="relative" ref={menuRef}>
      {isOpen && (
        <div
          role="menu"
          aria-label="Account menu"
          className="absolute bottom-full left-0 mb-2 w-60 bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] rounded-xl shadow-lg p-1.5 space-y-1 z-50 animate-fadeIn text-[#1C1D1F] dark:text-[#F2F2EF]"
        >
          <div className="px-3 py-2 border-b border-[#E2E2DB] dark:border-[#2A2D32]">
            <p className="text-xs font-semibold truncate">{user?.name || 'User'}</p>
            <p className="text-[11px] text-[#5C5E64] dark:text-[#A1A5AC] truncate font-mono">
              {user?.email || ''}
            </p>
          </div>

          {/* Theme Quick Toggle */}
          <div className="px-2.5 py-1.5 flex items-center justify-between">
            <span className="text-xs text-[#5C5E64] dark:text-[#A1A5AC]">Appearance</span>
            <div className="flex items-center space-x-0.5 bg-[#EFEFEA] dark:bg-[#121315] p-0.5 rounded-lg border border-[#E2E2DB] dark:border-[#2A2D32]">
              <button
                type="button"
                onClick={() => setTheme('light')}
                title="Light"
                aria-label="Light"
                className={`p-1 rounded text-xs transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'bg-[#FFFFFF] text-[#1C1D1F] shadow-xs'
                    : 'text-[#84878E] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
                }`}
              >
                <Sun className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                title="Dark"
                aria-label="Dark"
                className={`p-1 rounded text-xs transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-[#25282C] text-[#F2F2EF] shadow-xs'
                    : 'text-[#84878E] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
                }`}
              >
                <Moon className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('system')}
                title="System"
                aria-label="System"
                className={`p-1 rounded text-xs transition-colors cursor-pointer ${
                  theme === 'system'
                    ? 'bg-[#0F766E] dark:bg-[#20B2AA] text-white dark:text-[#0B1313] shadow-xs'
                    : 'text-[#84878E] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
                }`}
              >
                <Monitor className="h-3 w-3" />
              </button>
            </div>
          </div>

          {user?.role === 'admin' && onOpenAdmin && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                onOpenAdmin();
              }}
              className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#EFEFEA] dark:hover:bg-[#25282C] transition-colors cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Admin Management</span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onOpenSettings();
            }}
            className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] hover:bg-[#EFEFEA] dark:hover:bg-[#25282C] transition-colors cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Settings</span>
          </button>

          <div className="border-t border-[#E2E2DB] dark:border-[#2A2D32] my-0.5" />

          <button
            type="button"
            role="menuitem"
            onClick={async () => {
              setIsOpen(false);
              await logout();
            }}
            className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      )}

      {compact ? (
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          title={user?.name || 'User Profile'}
          aria-label="User Profile"
          aria-expanded={isOpen}
          className="h-9 w-9 rounded-lg bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] text-[#1C1D1F] dark:text-[#F2F2EF] flex items-center justify-center font-medium text-xs hover:border-[#0F766E]/50 dark:hover:border-[#2DD4BF]/50 transition-colors cursor-pointer"
        >
          {initials}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl bg-[#FFFFFF]/80 dark:bg-[#1E2023]/75 border border-[#E2E2DB] dark:border-[#2A2D32] hover:bg-[#FFFFFF] dark:hover:bg-[#25282C] transition-colors cursor-pointer"
        >
          <div className="flex items-center space-x-2.5 truncate min-w-0">
            <div className="h-7 w-7 rounded-lg bg-[#EAEAE4] dark:bg-[#25282C] border border-[#D8D8D0] dark:border-[#353940] text-[#1C1D1F] dark:text-[#F2F2EF] flex items-center justify-center font-medium text-xs shrink-0">
              {initials}
            </div>
            <div className="text-left truncate min-w-0">
              <p className="text-xs font-medium text-[#1C1D1F] dark:text-[#F2F2EF] truncate">
                {user?.name || 'User'}
              </p>
              <p className="text-[11px] text-[#5C5E64] dark:text-[#72767E] truncate">
                {user?.email || 'Active'}
              </p>
            </div>
          </div>
          <ChevronUp
            className={`h-3.5 w-3.5 text-[#84878E] shrink-0 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      )}
    </div>
  );
}
