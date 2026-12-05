/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Shield, Users, MessageSquare, Database, Activity, X } from 'lucide-react';
import { User } from '../types/index.js';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
}

export function AdminDashboard({ isOpen, onClose, currentUser }: AdminDashboardProps) {
  const [stats, setStats] = useState<any>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [providerStatus, setProviderStatus] = useState<any>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'logs'>('stats');

  useEffect(() => {
    if (isOpen && currentUser?.role === 'admin') {
      setLoading(true);
      setActionError(null);
      Promise.all([
        fetch('/api/admin/stats', { credentials: 'include' }).then((res) => res.json()),
        fetch('/api/admin/users', { credentials: 'include' }).then((res) => res.json()),
        fetch('/api/chat/providers', { credentials: 'include' })
          .then((res) => res.json())
          .catch(() => null),
      ])
        .then(([statsRes, usersRes, providersRes]) => {
          if (statsRes?.success) setStats(statsRes.stats);
          if (usersRes?.success) setUsersList(usersRes.users);
          if (providersRes?.success) setProviderStatus(providersRes.status);
        })
        .catch(() => {
          setActionError('Failed to load admin telemetry.');
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, currentUser]);

  if (!isOpen || currentUser?.role !== 'admin') return null;

  const toggleUserStatus = async (userId: number, currentStatus: string) => {
    setActionError(null);
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      const res = await fetch(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUsersList((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u))
        );
      } else {
        setActionError(data.message || 'Unable to update user status.');
      }
    } catch {
      setActionError('Network error while updating user status.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs animate-fadeIn">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Admin Oversight and System Analytics"
        className="bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] rounded-2xl shadow-xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden text-[#1C1D1F] dark:text-[#F2F2EF]"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E2DB] dark:border-[#2A2D32] bg-[#F7F7F4] dark:bg-[#161719]">
          <div className="flex items-center space-x-2.5">
            <div className="h-8 w-8 rounded-lg bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 border border-[#0F766E]/25 dark:border-[#2DD4BF]/25 text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Admin Oversight & System Analytics</h2>
              <p className="text-[11px] text-[#5C5E64] dark:text-[#A1A5AC]">
                Workspace telemetry, user accounts, and provider configuration
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin dashboard"
            className="p-1.5 rounded-lg text-[#84878E] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] hover:bg-[#EFEFEA] dark:hover:bg-[#25282C] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex border-b border-[#E2E2DB] dark:border-[#2A2D32] px-6 bg-[#EFEFEA]/50 dark:bg-[#121315] space-x-1">
          <button
            type="button"
            onClick={() => setActiveTab('stats')}
            className={`py-2.5 px-3.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === 'stats'
                ? 'border-[#0F766E] dark:border-[#2DD4BF] text-[#0F766E] dark:text-[#2DD4BF]'
                : 'border-transparent text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
            }`}
          >
            System Metrics
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`py-2.5 px-3.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === 'users'
                ? 'border-[#0F766E] dark:border-[#2DD4BF] text-[#0F766E] dark:text-[#2DD4BF]'
                : 'border-transparent text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
            }`}
          >
            Users ({usersList.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`py-2.5 px-3.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === 'logs'
                ? 'border-[#0F766E] dark:border-[#2DD4BF] text-[#0F766E] dark:text-[#2DD4BF]'
                : 'border-transparent text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
            }`}
          >
            Audit Logs
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {actionError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs font-medium"
            >
              {actionError}
            </div>
          )}
          {loading ? (
            <div className="text-center py-12 text-[#84878E] font-mono text-xs animate-pulse">
              Loading platform data...
            </div>
          ) : activeTab === 'stats' && stats ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="bg-[#F7F7F4] dark:bg-[#161719] p-4 rounded-xl border border-[#E2E2DB] dark:border-[#2A2D32] space-y-1">
                  <div className="flex items-center justify-between text-[#5C5E64] dark:text-[#A1A5AC]">
                    <span className="text-xs font-medium">Registered Users</span>
                    <Users className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                  </div>
                  <p className="text-2xl font-semibold font-mono tabular-nums">{stats.users}</p>
                  <p className="text-[11px] text-[#84878E]">Accounts in SQLite</p>
                </div>

                <div className="bg-[#F7F7F4] dark:bg-[#161719] p-4 rounded-xl border border-[#E2E2DB] dark:border-[#2A2D32] space-y-1">
                  <div className="flex items-center justify-between text-[#5C5E64] dark:text-[#A1A5AC]">
                    <span className="text-xs font-medium">Conversations</span>
                    <Database className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                  </div>
                  <p className="text-2xl font-semibold font-mono tabular-nums">{stats.conversations}</p>
                  <p className="text-[11px] text-[#84878E]">Persisted threads</p>
                </div>

                <div className="bg-[#F7F7F4] dark:bg-[#161719] p-4 rounded-xl border border-[#E2E2DB] dark:border-[#2A2D32] space-y-1">
                  <div className="flex items-center justify-between text-[#5C5E64] dark:text-[#A1A5AC]">
                    <span className="text-xs font-medium">Message Exchanges</span>
                    <MessageSquare className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                  </div>
                  <p className="text-2xl font-semibold font-mono tabular-nums">{stats.messages}</p>
                  <p className="text-[11px] text-[#84878E]">Prompt & response turns</p>
                </div>
              </div>

              <div className="bg-[#F7F7F4] dark:bg-[#161719] p-5 rounded-xl border border-[#E2E2DB] dark:border-[#2A2D32] space-y-3">
                <h3 className="text-xs font-semibold flex items-center space-x-2">
                  <Activity className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
                  <span>Configured AI Provider Services</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-[#FFFFFF] dark:bg-[#1E2023] rounded-xl border border-[#E2E2DB] dark:border-[#2A2D32] flex justify-between items-center gap-2">
                    <div className="min-w-0">
                      <p className="font-medium truncate">
                        {providerStatus?.geminiModel || 'gemini-3.8-flash'}
                      </p>
                      <p className="text-[11px] text-[#84878E]">Primary Engine (Gemini)</p>
                    </div>
                    <span
                      className={`text-[11px] font-mono shrink-0 ${
                        providerStatus?.geminiConfigured
                          ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {providerStatus ? (providerStatus.geminiConfigured ? 'Configured' : 'Not set') : 'Unknown'}
                    </span>
                  </div>

                  <div className="p-3 bg-[#FFFFFF] dark:bg-[#1E2023] rounded-xl border border-[#E2E2DB] dark:border-[#2A2D32] flex justify-between items-center gap-2">
                    <div className="min-w-0">
                      <p className="font-medium truncate">
                        {providerStatus?.groqModel || 'openai/gpt-oss-120b'}
                      </p>
                      <p className="text-[11px] text-[#84878E]">Fallback 1 (Groq)</p>
                    </div>
                    <span
                      className={`text-[11px] font-mono shrink-0 ${
                        providerStatus?.groqConfigured
                          ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {providerStatus ? (providerStatus.groqConfigured ? 'Configured' : 'Not set') : 'Unknown'}
                    </span>
                  </div>

                  <div className="p-3 bg-[#FFFFFF] dark:bg-[#1E2023] rounded-xl border border-[#E2E2DB] dark:border-[#2A2D32] flex justify-between items-center gap-2">
                    <div className="min-w-0">
                      <p className="font-medium truncate">
                        {providerStatus?.nvidiaModel || 'nvidia/nemotron-3.5-lightning-30b-a3b'}
                      </p>
                      <p className="text-[11px] text-[#84878E]">Fallback 2 (NVIDIA NIM)</p>
                    </div>
                    <span
                      className={`text-[11px] font-mono shrink-0 ${
                        providerStatus?.nvidiaConfigured
                          ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {providerStatus ? (providerStatus.nvidiaConfigured ? 'Configured' : 'Not set') : 'Unknown'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === 'users' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E2DB] dark:border-[#2A2D32] text-[#84878E] font-mono text-[11px]">
                  <tr>
                    <th className="pb-2.5 px-3">Name</th>
                    <th className="pb-2.5 px-3">Email</th>
                    <th className="pb-2.5 px-3">Role</th>
                    <th className="pb-2.5 px-3">Status</th>
                    <th className="pb-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E2DB] dark:divide-[#2A2D32]">
                  {usersList.map((u) => (
                    <tr key={u.id} className="hover:bg-[#F7F7F4] dark:hover:bg-[#161719]">
                      <td className="py-2.5 px-3 font-medium">{u.name}</td>
                      <td className="py-2.5 px-3 text-[#5C5E64] dark:text-[#A1A5AC] font-mono">{u.email}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] uppercase text-[#5C5E64] dark:text-[#A1A5AC]">
                        {u.role}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] uppercase">
                        <span className={u.status === 'suspended' ? 'text-rose-500' : 'text-[#0F766E] dark:text-[#2DD4BF]'}>
                          {u.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {u.id !== currentUser?.id && (
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(u.id, u.status)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                              u.status === 'suspended'
                                ? 'bg-[#0F766E] hover:bg-[#0D645D] text-white'
                                : 'bg-[#EFEFEA] dark:bg-[#25282C] hover:bg-rose-600 hover:text-white text-[#5C5E64] dark:text-[#A1A5AC]'
                            }`}
                          >
                            {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'logs' && stats ? (
            <div className="space-y-2 font-mono text-xs">
              {stats.recentLogs.map((log: any) => (
                <div
                  key={log.id}
                  className="p-3 bg-[#F7F7F4] dark:bg-[#161719] rounded-xl border border-[#E2E2DB] dark:border-[#2A2D32] flex justify-between items-center"
                >
                  <div className="space-y-0.5 min-w-0 pr-2">
                    <span className="text-[#0F766E] dark:text-[#2DD4BF] font-semibold text-[11px]">
                      {log.eventType}
                    </span>
                    <p className="text-[11px] text-[#5C5E64] dark:text-[#A1A5AC] truncate">
                      {log.metadata || 'Event registered'}
                    </p>
                  </div>
                  <span className="text-[10px] text-[#84878E] tabular-nums shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
