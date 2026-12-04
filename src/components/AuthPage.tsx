/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sparkles, Lock, Mail, User, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';

export function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, signup } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    if (isLogin) {
      const res = await login(email, password);
      if (res.success) {
        setSuccessMsg(res.message);
      } else {
        setError(res.message);
      }
    } else {
      if (!name.trim()) {
        setError('Name is required');
        setSubmitting(false);
        return;
      }
      const res = await signup(name, email, password);
      if (res.success) {
        setSuccessMsg(res.message);
      } else {
        setError(res.message);
      }
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#191A1C] p-4 font-sans selection:bg-teal-500/30 selection:text-teal-200 relative overflow-hidden text-[#F5F5F5]">
      <div className="relative z-10 w-full max-w-md bg-[#202124] border border-[#333538] rounded-2xl shadow-2xl p-7 sm:p-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="h-10 w-10 mx-auto rounded-xl bg-teal-500/10 border border-teal-500/30 text-[#20B2AA] flex items-center justify-center">
            <Sparkles className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F5]">AetherChat</h1>
          <p className="text-xs text-[#A1A1A1]">
            {isLogin ? 'Sign in to access your AI inquiry workspace' : 'Create an account to start conversations'}
          </p>
        </div>

        {/* Tab Switcher (Segmented Control) */}
        <div className="flex bg-[#151618] p-1 rounded-xl border border-[#333538]">
          <button
            type="button"
            onClick={() => { setIsLogin(true); setError(''); setSuccessMsg(''); }}
            className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              isLogin ? 'bg-[#242629] text-white shadow-xs' : 'text-[#777777] hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setIsLogin(false); setError(''); setSuccessMsg(''); }}
            className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              !isLogin ? 'bg-[#242629] text-white shadow-xs' : 'text-[#777777] hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Feedback Messages */}
        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium text-center animate-fadeIn">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-lg bg-teal-500/10 border border-teal-500/30 text-teal-400 text-xs font-medium text-center animate-fadeIn">
            {successMsg}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {!isLogin && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#A1A1A1]">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#777777]" />
                <input
                  type="text"
                  required
                  placeholder="Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#151618] border border-[#333538] text-xs text-white placeholder-[#777777] focus:outline-none focus:border-teal-500 transition-colors"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#A1A1A1]">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#777777]" />
              <input
                type="email"
                required
                placeholder="alex@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#151618] border border-[#333538] text-xs text-white placeholder-[#777777] focus:outline-none focus:border-teal-500 transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#A1A1A1]">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#777777]" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#151618] border border-[#333538] text-xs text-white placeholder-[#777777] focus:outline-none focus:border-teal-500 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#20B2AA] hover:bg-[#2dd4bf] text-black font-semibold text-xs shadow-xs transition-colors flex items-center justify-center space-x-2 disabled:opacity-50 mt-2"
          >
            <span>{submitting ? 'Authenticating...' : isLogin ? 'Sign In to Workspace' : 'Create Account'}</span>
            <ArrowRight className="h-3.5 w-3.5 stroke-[2.5]" />
          </button>
        </form>

        <div className="pt-2 border-t border-[#333538] text-center">
          <p className="text-[11px] text-[#777777] flex items-center justify-center space-x-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-500" />
            <span>SQLite Database · HTTP-only Session Cookie</span>
          </p>
        </div>
      </div>
    </div>
  );
}
