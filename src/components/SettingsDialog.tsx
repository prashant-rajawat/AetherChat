/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Settings, Moon, User, Check, Cpu } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle.js';
import { useAuth } from '../context/AuthContext.js';
import { AVAILABLE_MODELS } from './ModelSelector.js';

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
}

export function SettingsDialog({ isOpen, onClose, theme, setTheme }: SettingsDialogProps) {
  const { user, refreshAuth } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [defaultModel, setDefaultModel] = useState('gemini-3.8-flash');
  const [systemInstructions, setSystemInstructions] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name);
    }
    fetch('/api/users/profile', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.preferences) {
          if (data.preferences.defaultModel) setDefaultModel(data.preferences.defaultModel);
          if (data.preferences.systemInstructions) setSystemInstructions(data.preferences.systemInstructions);
        }
      })
      .catch(() => {});
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      await fetch('/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
        credentials: 'include',
      });

      await fetch('/api/users/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme, defaultModel, systemInstructions }),
        credentials: 'include',
      });

      await refreshAuth();
      setMessage('Settings saved successfully');
      setTimeout(() => {
        setMessage('');
        onClose();
      }, 1000);
    } catch (err) {
      setMessage('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white dark:bg-[#1E2022] border border-[#E5E5E8] dark:border-[#333538] rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden text-neutral-900 dark:text-[#F5F5F5]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E5E8] dark:border-[#26282B]">
          <div className="flex items-center space-x-2">
            <Settings className="h-4 w-4 text-[#20B2AA]" />
            <h2 className="text-sm font-semibold">Settings & Preferences</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#242629] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {message && (
            <div className="p-2.5 rounded-lg bg-teal-500/10 border border-teal-500/30 text-teal-600 dark:text-teal-400 text-xs font-medium text-center">
              {message}
            </div>
          )}

          {/* Profile Section */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-neutral-500 dark:text-[#777777] uppercase tracking-wider font-mono">
              Profile
            </span>
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-700 dark:text-[#A1A1A1]">Display Name</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-3.5 w-3.5 text-neutral-400 dark:text-[#777777]" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-neutral-100 dark:bg-[#151618] border border-neutral-300 dark:border-[#333538] text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-teal-500 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Appearance Section */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-neutral-500 dark:text-[#777777] uppercase tracking-wider font-mono">
              Appearance
            </span>
            <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-[#151618] border border-neutral-200 dark:border-[#333538]">
              <div className="flex items-center space-x-2.5">
                <Moon className="h-4 w-4 text-[#20B2AA]" />
                <div>
                  <p className="text-xs font-medium text-neutral-900 dark:text-white">Theme</p>
                  <p className="text-[11px] text-neutral-500 dark:text-[#777777]">Choose light, dark, or system preference.</p>
                </div>
              </div>
              <ThemeToggle theme={theme} setTheme={setTheme} />
            </div>
          </div>

          {/* AI Model & System Prompt */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-neutral-500 dark:text-[#777777] uppercase tracking-wider font-mono">
              AI Configuration
            </span>
            <div className="space-y-3 p-3.5 rounded-xl bg-neutral-50 dark:bg-[#151618] border border-neutral-200 dark:border-[#333538]">
              <div>
                <label className="text-xs font-medium text-neutral-700 dark:text-[#A1A1A1]">Default Model</label>
                <select
                  value={defaultModel}
                  onChange={(e) => setDefaultModel(e.target.value)}
                  className="w-full mt-1 p-2 rounded-lg bg-white dark:bg-[#202124] border border-neutral-300 dark:border-[#333538] text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-teal-500"
                >
                  {AVAILABLE_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.provider})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-neutral-700 dark:text-[#A1A1A1]">Custom System Instructions</label>
                <textarea
                  rows={2}
                  value={systemInstructions}
                  onChange={(e) => setSystemInstructions(e.target.value)}
                  placeholder="e.g., Provide concise, structured explanations with runnable code examples..."
                  className="w-full mt-1 p-2 rounded-lg bg-white dark:bg-[#202124] border border-neutral-300 dark:border-[#333538] text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-teal-500 resize-none"
                />
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end space-x-2.5 pt-3 border-t border-[#E5E5E8] dark:border-[#26282B]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-[#A1A1A1] hover:bg-neutral-100 dark:hover:bg-[#242629] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 rounded-lg bg-[#20B2AA] hover:bg-[#2dd4bf] text-black text-xs font-semibold shadow-xs transition-colors flex items-center space-x-1.5"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
