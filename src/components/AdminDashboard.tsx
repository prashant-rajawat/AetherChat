/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Shield, Users, MessageSquare, Database, Activity, X, UserX, UserCheck } from 'lucide-react';
import { User } from '../types/index.js';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
}

export function AdminDashboard({ isOpen, onClose, currentUser }: AdminDashboardProps) {
  const [stats, setStats] = useState<any>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'logs'>('stats');

  useEffect(() => {
    if (isOpen && currentUser?.role === 'admin') {
      setLoading(true);
      Promise.all([
        fetch('/api/admin/stats', { credentials: 'include' }).then((res) => res.json()),
        fetch('/api/admin/users', { credentials: 'include' }).then((res) => res.json()),
      ])
        .then(([statsRes, usersRes]) => {
          if (statsRes.success) setStats(statsRes.stats);
          if (usersRes.success) setUsersList(usersRes.users);
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, currentUser]);

  if (!isOpen || currentUser?.role !== 'admin') return null;

  const toggleUserStatus = async (userId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    const res = await fetch(`/api/admin/users/${userId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
      credentials: 'include',
    });
    const data = await res.json();
    if (data.success) {
      setUsersList((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u))
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white dark:bg-[#1E2022] border border-[#E5E5E8] dark:border-[#333538] rounded-2xl shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden text-neutral-900 dark:text-[#F5F5F5]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E5E8] dark:border-[#26282B] bg-neutral-50 dark:bg-[#151618]">
          <div className="flex items-center space-x-2.5">
            <div className="h-8 w-8 rounded-lg bg-teal-500/10 border border-teal-500/30 text-[#20B2AA] flex items-center justify-center">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Admin Oversight & System Analytics</h2>
              <p className="text-[11px] text-neutral-500 dark:text-[#777777]">Production telemetry, user accounts, and failover status</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close admin dashboard"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-[#202124] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Controls (Clean Segmented Tabs) */}
        <div className="flex border-b border-[#E5E5E8] dark:border-[#26282B] px-6 bg-neutral-100/50 dark:bg-[#191A1C] space-x-1">
          <button
            onClick={() => setActiveTab('stats')}
            className={`py-2.5 px-3.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'stats'
                ? 'border-teal-500 text-teal-600 dark:text-[#20B2AA]'
                : 'border-transparent text-neutral-500 dark:text-[#777777] hover:text-neutral-900 dark:hover:text-[#F5F5F5]'
            }`}
          >
            System Metrics
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`py-2.5 px-3.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'users'
                ? 'border-teal-500 text-teal-600 dark:text-[#20B2AA]'
                : 'border-transparent text-neutral-500 dark:text-[#777777] hover:text-neutral-900 dark:hover:text-[#F5F5F5]'
            }`}
          >
            Users ({usersList.length})
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`py-2.5 px-3.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'logs'
                ? 'border-teal-500 text-teal-600 dark:text-[#20B2AA]'
                : 'border-transparent text-neutral-500 dark:text-[#777777] hover:text-neutral-900 dark:hover:text-[#F5F5F5]'
            }`}
          >
            Audit Logs
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="text-center py-12 text-neutral-500 dark:text-[#777777] font-mono text-xs animate-pulse">
              Loading platform data...
            </div>
          ) : activeTab === 'stats' && stats ? (
            <div className="space-y-6">
              {/* Stat Cards with Tabular Numerals */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="bg-neutral-50 dark:bg-[#151618] p-4 rounded-xl border border-neutral-200 dark:border-[#333538] space-y-1">
                  <div className="flex items-center justify-between text-neutral-500 dark:text-[#A1A1A1]">
                    <span className="text-xs font-medium">Registered Users</span>
                    <Users className="h-4 w-4 text-[#20B2AA]" />
                  </div>
                  <p className="text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-[#F5F5F5]">
                    {stats.users}
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-[#777777]">Active accounts in SQLite</p>
                </div>

                <div className="bg-neutral-50 dark:bg-[#151618] p-4 rounded-xl border border-neutral-200 dark:border-[#333538] space-y-1">
                  <div className="flex items-center justify-between text-neutral-500 dark:text-[#A1A1A1]">
                    <span className="text-xs font-medium">Conversations</span>
                    <Database className="h-4 w-4 text-[#20B2AA]" />
                  </div>
                  <p className="text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-[#F5F5F5]">
                    {stats.conversations}
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-[#777777]">Total persisted threads</p>
                </div>

                <div className="bg-neutral-50 dark:bg-[#151618] p-4 rounded-xl border border-neutral-200 dark:border-[#333538] space-y-1">
                  <div className="flex items-center justify-between text-neutral-500 dark:text-[#A1A1A1]">
                    <span className="text-xs font-medium">Message Exchanges</span>
                    <MessageSquare className="h-4 w-4 text-[#20B2AA]" />
                  </div>
                  <p className="text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-[#F5F5F5]">
                    {stats.messages}
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-[#777777]">Prompt & response interactions</p>
                </div>
              </div>

              {/* Provider Engine Status Box */}
              <div className="bg-neutral-50 dark:bg-[#151618] p-5 rounded-xl border border-neutral-200 dark:border-[#333538] space-y-3">
                <h3 className="text-xs font-semibold text-neutral-900 dark:text-[#F5F5F5] flex items-center space-x-2">
                  <Activity className="h-3.5 w-3.5 text-[#20B2AA]" />
                  <span>Configured AI Provider Services</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-white dark:bg-[#202124] rounded-lg border border-neutral-200 dark:border-[#333538] flex justify-between items-center">
                    <div>
                      <p className="font-medium text-neutral-900 dark:text-white">Gemini 3.8 Flash</p>
                      <p className="text-[10px] text-neutral-500 dark:text-[#777777]">Primary Engine</p>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-600 dark:text-[#20B2AA] border border-teal-500/20">
                      Active
                    </span>
                  </div>

                  <div className="p-3 bg-white dark:bg-[#202124] rounded-lg border border-neutral-200 dark:border-[#333538] flex justify-between items-center">
                    <div>
                      <p className="font-medium text-neutral-900 dark:text-white">Groq GPT-OSS 120B</p>
                      <p className="text-[10px] text-neutral-500 dark:text-[#777777]">Fallback 1</p>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-600 dark:text-[#20B2AA] border border-teal-500/20">
                      Active
                    </span>
                  </div>

                  <div className="p-3 bg-white dark:bg-[#202124] rounded-lg border border-neutral-200 dark:border-[#333538] flex justify-between items-center">
                    <div>
                      <p className="font-medium text-neutral-900 dark:text-white">NVIDIA Nemotron 30B</p>
                      <p className="text-[10px] text-neutral-500 dark:text-[#777777]">Fallback 2</p>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-600 dark:text-[#20B2AA] border border-teal-500/20">
                      Active
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === 'users' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-200 dark:border-[#333538] text-neutral-500 dark:text-[#777777] font-mono text-[11px]">
                  <tr>
                    <th className="pb-2.5 px-3">Name</th>
                    <th className="pb-2.5 px-3">Email</th>
                    <th className="pb-2.5 px-3">Role</th>
                    <th className="pb-2.5 px-3">Status</th>
                    <th className="pb-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-[#26282B]">
                  {usersList.map((u) => (
                    <tr key={u.id} className="hover:bg-neutral-50 dark:hover:bg-[#151618]">
                      <td className="py-2.5 px-3 font-medium text-neutral-900 dark:text-[#F5F5F5]">{u.name}</td>
                      <td className="py-2.5 px-3 text-neutral-500 dark:text-[#A1A1A1] font-mono">{u.email}</td>
                      <td className="py-2.5 px-3">
                        <span className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                          u.role === 'admin'
                            ? 'bg-teal-500/10 text-teal-600 dark:text-[#20B2AA] border border-teal-500/20'
                            : 'bg-neutral-100 dark:bg-[#242629] text-neutral-600 dark:text-[#A1A1A1]'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                          u.status === 'suspended'
                            ? 'bg-rose-500/10 text-rose-500'
                            : 'bg-emerald-500/10 text-emerald-500'
                        }`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {u.id !== currentUser?.id && (
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(u.id, u.status)}
                            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                              u.status === 'suspended'
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                : 'bg-neutral-200 dark:bg-[#242629] hover:bg-rose-600 hover:text-white text-neutral-700 dark:text-[#A1A1A1]'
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
                  className="p-3 bg-neutral-50 dark:bg-[#151618] rounded-xl border border-neutral-200 dark:border-[#333538] flex justify-between items-center"
                >
                  <div className="space-y-0.5 min-w-0 pr-2">
                    <span className="text-teal-600 dark:text-[#20B2AA] font-semibold text-[11px]">{log.eventType}</span>
                    <p className="text-[11px] text-neutral-500 dark:text-[#777777] truncate">{log.metadata || 'Event registered'}</p>
                  </div>
                  <span className="text-[10px] text-neutral-400 dark:text-[#777777] tabular-nums shrink-0">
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
