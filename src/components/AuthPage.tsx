/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Lock, Mail, User, ArrowRight, Eye, EyeOff, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useTheme } from '../hooks/useTheme.js';
import { BrandLogo } from './BrandLogo.js';
import { ThemeToggle } from './ThemeToggle.js';

export function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, signup } = useAuth();
  const { theme, setTheme } = useTheme();

  const switchMode = (loginMode: boolean) => {
    setIsLogin(loginMode);
    setError('');
    setSuccessMsg('');
    setShowPassword(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!isLogin) {
      if (name.trim().length < 2) {
        setError('Full name must be at least 2 characters.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (isLogin) {
        const res = await login(cleanEmail, password);
        if (res.success) {
          setSuccessMsg(res.message);
        } else {
          setError(res.message);
        }
      } else {
        const res = await signup(name.trim(), cleanEmail, password);
        if (res.success) {
          setSuccessMsg(res.message);
        } else {
          setError(res.message);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F7F7F4] dark:bg-[#161719] text-[#1C1D1F] dark:text-[#F2F2EF] font-sans transition-colors">
      {/* Subtle Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
        <BrandLogo size="md" />
        <ThemeToggle theme={theme} setTheme={setTheme} />
      </header>

      {/* Main Two-Column Centered Layout */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 sm:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Editorial Brand Column */}
          <section className="lg:col-span-6 space-y-6 text-left">
            <div className="space-y-3 max-w-lg">
              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.15] text-[#1C1D1F] dark:text-[#F2F2EF]">
                Your workspace for thoughtful AI conversations.
              </h1>
              <p className="text-sm sm:text-base text-[#5C5E64] dark:text-[#A1A5AC] leading-relaxed">
                Bring powerful AI models together in one simple workspace. Organize research threads,
                compare model synthesis, and pick up right where you left off.
              </p>
            </div>

            {/* Restrained Geometric Architectural Artwork */}
            <div className="hidden sm:block rounded-2xl border border-[#E2E2DB] dark:border-[#2A2D32] bg-[#FFFFFF]/70 dark:bg-[#1E2023]/70 p-6 max-w-lg">
              <svg
                viewBox="0 0 420 150"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="w-full h-auto text-[#1C1D1F] dark:text-[#F2F2EF]"
              >
                {/* Hairline horizontal grid */}
                <line x1="16" y1="30" x2="404" y2="30" stroke="currentColor" strokeOpacity="0.08" />
                <line x1="16" y1="75" x2="404" y2="75" stroke="currentColor" strokeOpacity="0.08" />
                <line x1="16" y1="120" x2="404" y2="120" stroke="currentColor" strokeOpacity="0.08" />

                {/* Left thread source nodes */}
                <rect x="24" y="20" width="96" height="22" rx="6" className="fill-[#EFEFEA] dark:fill-[#25282C]" stroke="currentColor" strokeOpacity="0.14" />
                <rect x="34" y="29" width="54" height="4" rx="2" fill="currentColor" fillOpacity="0.35" />

                <rect x="24" y="64" width="112" height="22" rx="6" className="fill-[#EFEFEA] dark:fill-[#25282C]" stroke="currentColor" strokeOpacity="0.14" />
                <rect x="34" y="73" width="68" height="4" rx="2" fill="currentColor" fillOpacity="0.45" />

                <rect x="24" y="108" width="88" height="22" rx="6" className="fill-[#EFEFEA] dark:fill-[#25282C]" stroke="currentColor" strokeOpacity="0.14" />
                <rect x="34" y="117" width="44" height="4" rx="2" fill="currentColor" fillOpacity="0.3" />

                {/* Connecting Bezier paths */}
                <path d="M120 31 C165 31, 165 75, 206 75" stroke="#0F766E" className="dark:stroke-[#2DD4BF]" strokeWidth="1.5" strokeOpacity="0.45" />
                <path d="M136 75 L206 75" stroke="#0F766E" className="dark:stroke-[#2DD4BF]" strokeWidth="1.5" strokeOpacity="0.7" />
                <path d="M112 119 C165 119, 165 75, 206 75" stroke="#0F766E" className="dark:stroke-[#2DD4BF]" strokeWidth="1.5" strokeOpacity="0.45" />

                {/* Central synthesis node */}
                <circle cx="206" cy="75" r="5" className="fill-[#0F766E] dark:fill-[#2DD4BF]" />

                {/* Clean response workspace frame */}
                <path d="M211 75 L248 75" stroke="#0F766E" className="dark:stroke-[#2DD4BF]" strokeWidth="1.5" strokeOpacity="0.7" />
                <rect x="248" y="28" width="148" height="94" rx="10" className="fill-[#FFFFFF] dark:fill-[#161719]" stroke="currentColor" strokeOpacity="0.16" />
                <rect x="264" y="46" width="84" height="6" rx="3" className="fill-[#0F766E] dark:fill-[#2DD4BF]" fillOpacity="0.8" />
                <rect x="264" y="64" width="114" height="5" rx="2.5" fill="currentColor" fillOpacity="0.22" />
                <rect x="264" y="77" width="102" height="5" rx="2.5" fill="currentColor" fillOpacity="0.22" />
                <rect x="264" y="90" width="76" height="5" rx="2.5" fill="currentColor" fillOpacity="0.16" />
              </svg>
            </div>

            {/* Unboxed Metadata Highlights */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C5E64] dark:text-[#A1A5AC]">
              <span>Multi-model routing</span>
              <span aria-hidden="true" className="text-[#84878E]">·</span>
              <span>Persistent conversation history</span>
              <span aria-hidden="true" className="text-[#84878E]">·</span>
              <span>Private local workspace</span>
            </div>
          </section>

          {/* Right Form Card */}
          <section className="lg:col-span-6 w-full flex lg:justify-end">
            <div className="w-full max-w-md bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
              {/* Heading */}
              <div className="space-y-1.5">
                <h2 className="text-xl font-semibold tracking-tight text-[#1C1D1F] dark:text-[#F2F2EF]">
                  {isLogin ? 'Welcome back' : 'Create your account'}
                </h2>
                <p className="text-xs sm:text-sm text-[#5C5E64] dark:text-[#A1A5AC]">
                  {isLogin
                    ? 'Sign in to continue to your threads and preferences.'
                    : 'Set up your personal workspace in seconds.'}
                </p>
              </div>

              {/* Segmented Switcher */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 bg-[#EFEFEA] dark:bg-[#121315] p-1 rounded-xl border border-[#E2E2DB] dark:border-[#2A2D32]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isLogin}
                  onClick={() => switchMode(true)}
                  className={`py-2 text-xs font-medium rounded-lg transition-all cursor-pointer ${
                    isLogin
                      ? 'bg-[#FFFFFF] dark:bg-[#25282C] text-[#1C1D1F] dark:text-[#F2F2EF] shadow-xs'
                      : 'text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isLogin}
                  onClick={() => switchMode(false)}
                  className={`py-2 text-xs font-medium rounded-lg transition-all cursor-pointer ${
                    !isLogin
                      ? 'bg-[#FFFFFF] dark:bg-[#25282C] text-[#1C1D1F] dark:text-[#F2F2EF] shadow-xs'
                      : 'text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {/* Validation / Feedback Alerts */}
              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-500/8 border border-rose-500/25 text-rose-700 dark:text-rose-400 text-xs font-medium flex items-start space-x-2 animate-fadeIn"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              {successMsg && (
                <div
                  role="status"
                  className="p-3 rounded-xl bg-[#0F766E]/10 dark:bg-[#2DD4BF]/10 border border-[#0F766E]/25 dark:border-[#2DD4BF]/25 text-[#0F766E] dark:text-[#2DD4BF] text-xs font-medium text-center animate-fadeIn"
                >
                  {successMsg}
                </div>
              )}

              {/* Auth Form */}
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {!isLogin && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-medium text-[#1C1D1F] dark:text-[#E2E2DE]"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#84878E]" />
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        required
                        placeholder="Alex Morgan"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32] text-sm text-[#1C1D1F] dark:text-[#F2F2EF] placeholder-[#84878E] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] transition-colors"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-[#1C1D1F] dark:text-[#E2E2DE]"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#84878E]" />
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="alex@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32] text-sm text-[#1C1D1F] dark:text-[#F2F2EF] placeholder-[#84878E] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-[#1C1D1F] dark:text-[#E2E2DE]"
                    >
                      Password
                    </label>
                    {!isLogin && (
                      <span className="text-[11px] text-[#84878E]">Minimum 6 characters</span>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#84878E]" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isLogin ? 'current-password' : 'new-password'}
                      required
                      placeholder={isLogin ? 'Enter your password' : 'Create a password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-10 pl-10 pr-10 rounded-xl bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32] text-sm text-[#1C1D1F] dark:text-[#F2F2EF] placeholder-[#84878E] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#84878E] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-10 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] dark:bg-[#20B2AA] dark:hover:bg-[#2DD4BF] text-white dark:text-[#0B1313] font-semibold text-sm shadow-xs transition-colors flex items-center justify-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed mt-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{isLogin ? 'Signing in...' : 'Creating account...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{isLogin ? 'Sign In' : 'Create Account'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="pt-4 border-t border-[#E2E2DB] dark:border-[#2A2D32] flex items-center justify-center space-x-1.5 text-[11px] text-[#84878E]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
                <span>Private session cookie · Local workspace persistence</span>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
