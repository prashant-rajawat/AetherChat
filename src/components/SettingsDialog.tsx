/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Settings, Moon, User, Lock, Check, Key } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle.js';
import { useAuth } from '../context/AuthContext.js';
import { AVAILABLE_MODELS } from './ModelSelector.js';
import { ProviderSettingsModal } from './ProviderSettingsModal.js';

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  onPreferencesSaved?: (prefs: { defaultModel: string }) => void;
}

export function SettingsDialog({
  isOpen,
  onClose,
  theme,
  setTheme,
  onPreferencesSaved,
}: SettingsDialogProps) {
  const { user, refreshAuth } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [defaultModel, setDefaultModel] = useState('gemini-3.8-flash');
  const [systemInstructions, setSystemInstructions] = useState('');
  const [saving, setSaving] = useState(false);
  const [isProviderModalOpen, setIsProviderModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const userId = user?.id;
  const userName = user?.name || '';

  useEffect(() => {
    if (!isOpen) return;
    if (userName) {
      setName(userName);
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setFeedback(null);

    fetch('/api/users/profile', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.preferences) {
          if (data.preferences.defaultModel) setDefaultModel(data.preferences.defaultModel);
          if (typeof data.preferences.systemInstructions === 'string') {
            setSystemInstructions(data.preferences.systemInstructions);
          }
        }
      })
      .catch(() => {});
  }, [isOpen, userId, userName]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setFeedback({ type: 'error', text: 'Display name must be at least 2 characters.' });
      return;
    }

    const wantsPasswordChange =
      Boolean(currentPassword) || Boolean(newPassword) || Boolean(confirmPassword);
    if (wantsPasswordChange) {
      if (!currentPassword) {
        setFeedback({ type: 'error', text: 'Current password is required to change your password.' });
        return;
      }
      if (newPassword.length < 6) {
        setFeedback({ type: 'error', text: 'New password must be at least 6 characters.' });
        return;
      }
      if (newPassword !== confirmPassword) {
        setFeedback({ type: 'error', text: 'New password and confirmation do not match.' });
        return;
      }
    }

    setSaving(true);
    try {
      const profilePayload: Record<string, string> = { name: trimmedName };
      if (wantsPasswordChange) {
        profilePayload.currentPassword = currentPassword;
        profilePayload.newPassword = newPassword;
      }

      const profileRes = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profilePayload),
        credentials: 'include',
      });
      const profileData = await profileRes.json();
      if (!profileRes.ok || !profileData.success) {
        setFeedback({
          type: 'error',
          text: profileData.message || 'Unable to update profile.',
        });
        return;
      }

      const prefsRes = await fetch('/api/users/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme, defaultModel, systemInstructions }),
        credentials: 'include',
      });
      const prefsData = await prefsRes.json();
      if (!prefsRes.ok || !prefsData.success) {
        setFeedback({
          type: 'error',
          text: prefsData.message || 'Unable to save preferences.',
        });
        return;
      }

      await refreshAuth();
      onPreferencesSaved?.({ defaultModel });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({ type: 'success', text: 'Settings saved successfully' });
      setTimeout(() => {
        setFeedback(null);
        onClose();
      }, 900);
    } catch {
      setFeedback({ type: 'error', text: 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Settings and Preferences"
        className="bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] rounded-2xl shadow-xl max-w-lg w-full overflow-hidden text-[#1C1D1F] dark:text-[#F2F2EF]"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E2DB] dark:border-[#2A2D32]">
          <div className="flex items-center space-x-2">
            <Settings className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
            <h2 className="text-sm font-semibold">Settings & Preferences</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-lg text-[#84878E] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] hover:bg-[#EFEFEA] dark:hover:bg-[#25282C] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`p-2.5 rounded-xl border text-xs font-medium text-center ${
                feedback.type === 'error'
                  ? 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
                  : 'bg-[#0F766E]/10 dark:bg-[#2DD4BF]/10 border-[#0F766E]/25 dark:border-[#2DD4BF]/25 text-[#0F766E] dark:text-[#2DD4BF]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-[#84878E] uppercase tracking-wider">
              Profile & Security
            </span>
            <div className="space-y-3 p-3.5 rounded-xl bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32]">
              <div className="space-y-1.5">
                <label htmlFor="settings-name" className="text-xs font-medium text-[#5C5E64] dark:text-[#A1A5AC]">
                  Display Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#84878E]" />
                  <input
                    id="settings-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] text-xs text-[#1C1D1F] dark:text-[#F2F2EF] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] transition-colors"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[#E2E2DB] dark:border-[#2A2D32] space-y-2.5">
                <div className="flex items-center space-x-1.5 text-xs font-medium text-[#5C5E64] dark:text-[#A1A5AC]">
                  <Lock className="h-3.5 w-3.5 text-[#84878E]" />
                  <span>Change Password (optional)</span>
                </div>
                <input
                  id="settings-current-password"
                  type="password"
                  autoComplete="current-password"
                  aria-label="Current password"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] text-xs text-[#1C1D1F] dark:text-[#F2F2EF] placeholder-[#84878E] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] transition-colors"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    id="settings-new-password"
                    type="password"
                    autoComplete="new-password"
                    aria-label="New password"
                    placeholder="New password (6+ chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] text-xs text-[#1C1D1F] dark:text-[#F2F2EF] placeholder-[#84878E] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] transition-colors"
                  />
                  <input
                    id="settings-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    aria-label="Confirm new password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] text-xs text-[#1C1D1F] dark:text-[#F2F2EF] placeholder-[#84878E] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-[#84878E] uppercase tracking-wider">
              Appearance
            </span>
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32]">
              <div className="flex items-center space-x-2.5">
                <Moon className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                <div>
                  <p className="text-xs font-medium">Theme</p>
                  <p className="text-[11px] text-[#5C5E64] dark:text-[#A1A5AC]">
                    Choose light, dark, or system preference.
                  </p>
                </div>
              </div>
              <ThemeToggle theme={theme} setTheme={setTheme} />
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-[#84878E] uppercase tracking-wider">
              AI Configuration
            </span>
            <div className="space-y-3 p-3.5 rounded-xl bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32]">
              <div>
                <label htmlFor="settings-model" className="text-xs font-medium text-[#5C5E64] dark:text-[#A1A5AC]">
                  Default Model
                </label>
                <select
                  id="settings-model"
                  value={defaultModel}
                  onChange={(e) => setDefaultModel(e.target.value)}
                  className="w-full h-9 mt-1 px-2.5 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] text-xs text-[#1C1D1F] dark:text-[#F2F2EF] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                >
                  {AVAILABLE_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.provider})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="settings-instructions" className="text-xs font-medium text-[#5C5E64] dark:text-[#A1A5AC]">
                  Custom System Instructions
                </label>
                <textarea
                  id="settings-instructions"
                  rows={2}
                  value={systemInstructions}
                  onChange={(e) => setSystemInstructions(e.target.value)}
                  placeholder="e.g., Provide concise, structured explanations with runnable code examples..."
                  className="w-full mt-1 p-2.5 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] text-xs text-[#1C1D1F] dark:text-[#F2F2EF] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] resize-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setIsProviderModalOpen(true)}
                  className="w-full py-2 px-3 rounded-xl bg-[#FFFFFF] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Key className="h-3.5 w-3.5" />
                  <span>Configure Bring Your Own API Key (BYOK) Providers</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-2.5 pt-3 border-t border-[#E2E2DB] dark:border-[#2A2D32]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#5C5E64] dark:text-[#A1A5AC] hover:bg-[#EFEFEA] dark:hover:bg-[#25282C] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] dark:bg-[#20B2AA] dark:hover:bg-[#2DD4BF] text-white dark:text-[#0B1313] text-xs font-semibold shadow-xs transition-colors flex items-center space-x-1.5 cursor-pointer disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>

      <ProviderSettingsModal
        isOpen={isProviderModalOpen}
        onClose={() => setIsProviderModalOpen(false)}
      />
    </div>
  );
}
