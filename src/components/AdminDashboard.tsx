/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Shield, Users, MessageSquare, Database, Activity, UserX, UserCheck, X } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Admin Management & Analytics</h2>
              <p className="text-xs text-slate-400">Secure system oversight and user management</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close admin dashboard"
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-800 transition-all"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 px-6 bg-slate-950/30 space-x-2">
          <button
            onClick={() => setActiveTab('stats')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'stats' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            System Overview
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'users' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            User Management ({usersList.length})
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'logs' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Audit Logs
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="text-center py-12 text-slate-400 font-mono animate-pulse">Loading admin data...</div>
          ) : activeTab === 'stats' && stats ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-indigo-400">
                    <Users className="h-5 w-5" />
                    <span className="text-xs font-mono bg-indigo-500/10 px-2 py-0.5 rounded">Registered</span>
                  </div>
                  <p className="text-2xl font-bold">{stats.users}</p>
                  <p className="text-xs text-slate-400">Total Users</p>
                </div>

                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-purple-400">
                    <Database className="h-5 w-5" />
                    <span className="text-xs font-mono bg-purple-500/10 px-2 py-0.5 rounded">Sessions</span>
                  </div>
                  <p className="text-2xl font-bold">{stats.conversations}</p>
                  <p className="text-xs text-slate-400">Total Conversations</p>
                </div>

                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-emerald-400">
                    <MessageSquare className="h-5 w-5" />
                    <span className="text-xs font-mono bg-emerald-500/10 px-2 py-0.5 rounded">Exchanges</span>
                  </div>
                  <p className="text-2xl font-bold">{stats.messages}</p>
                  <p className="text-xs text-slate-400">Total Messages</p>
                </div>
              </div>

              <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-4">
                <h3 className="text-sm font-semibold flex items-center space-x-2">
                  <Activity className="h-4 w-4 text-indigo-400" />
                  <span>Multi-Provider AI Engine Status</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex justify-between items-center">
                    <span>Gemini Primary</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400">Active</span>
                  </div>
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex justify-between items-center">
                    <span>Groq Fallback</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400">Active</span>
                  </div>
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex justify-between items-center">
                    <span>NVIDIA NIM</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400">Active</span>
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === 'users' ? (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-slate-400 uppercase font-mono">
                    <tr>
                      <th className="pb-3 px-4">Name</th>
                      <th className="pb-3 px-4">Email</th>
                      <th className="pb-3 px-4">Role</th>
                      <th className="pb-3 px-4">Status</th>
                      <th className="pb-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {usersList.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-950/40">
                        <td className="py-3 px-4 font-semibold">{u.name}</td>
                        <td className="py-3 px-4 text-slate-400">{u.email}</td>
                        <td className="py-3 px-4 font-mono uppercase text-[10px]">
                          <span className={`px-2 py-0.5 rounded ${u.role === 'admin' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-800 text-slate-300'}`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[10px]">
                          <span className={`px-2 py-0.5 rounded ${u.status === 'suspended' ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {u.id !== currentUser?.id && (
                            <button
                              onClick={() => toggleUserStatus(u.id, u.status)}
                              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                                u.status === 'suspended'
                                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                  : 'bg-rose-600 hover:bg-rose-500 text-white'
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
            </div>
          ) : activeTab === 'logs' && stats ? (
            <div className="space-y-3 font-mono text-xs">
              {stats.recentLogs.map((log: any) => (
                <div key={log.id} className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex justify-between items-center">
                  <div className="space-y-1">
                    <span className="text-indigo-400 font-semibold">{log.eventType}</span>
                    <p className="text-[10px] text-slate-500">{log.metadata || 'No metadata'}</p>
                  </div>
                  <span className="text-[10px] text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
