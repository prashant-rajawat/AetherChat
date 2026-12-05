/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Key, Plus, Trash2, Check, RefreshCw, AlertCircle, Shield, Globe } from 'lucide-react';
import { PROVIDER_CATALOG, ProviderCatalogEntry } from '../../server/src/services/ai/providers/registry.js'; // Note: frontend safe catalog or fetched from api

interface UserProviderConnection {
  id: number;
  providerId: string;
  providerName: string;
  apiKeyMasked: string;
  baseUrl: string | null;
  defaultModel: string;
  isFallbackEnabled: boolean;
  isValid: boolean;
  lastValidatedAt: string | null;
}

interface ProviderSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProviderSettingsModal({ isOpen, onClose }: ProviderSettingsModalProps) {
  const [catalog, setCatalog] = useState<ProviderCatalogEntry[]>([]);
  const [providers, setProviders] = useState<UserProviderConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProviderId, setSelectedProviderId] = useState('openrouter');
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [defaultModel, setDefaultModel] = useState('');
  const [isFallbackEnabled, setIsFallbackEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [catRes, provRes] = await Promise.all([
        fetch('/api/providers/catalog', { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/providers', { credentials: 'include' }).then((r) => r.json()),
      ]);

      if (catRes.success) {
        setCatalog(catRes.catalog);
        if (catRes.catalog.length > 0 && !selectedProviderId) {
          setSelectedProviderId(catRes.catalog[0].providerId);
        }
      }
      if (provRes.success) {
        setProviders(provRes.providers);
      }
    } catch {
      setFeedback({ type: 'error', text: 'Failed to load provider settings.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
      setApiKey('');
      setFeedback(null);
    }
  }, [isOpen]);

  const activeCatalogEntry = catalog.find((c) => c.providerId === selectedProviderId);

  useEffect(() => {
    if (activeCatalogEntry) {
      setBaseUrl(activeCatalogEntry.defaultBaseUrl || '');
      if (activeCatalogEntry.models.length > 0) {
        setDefaultModel(activeCatalogEntry.models[0].id);
      }
    }
  }, [selectedProviderId, catalog]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      setFeedback({ type: 'error', text: 'API key is required.' });
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: selectedProviderId,
          apiKey: apiKey.trim(),
          baseUrl: baseUrl.trim() || null,
          defaultModel: defaultModel.trim(),
          isFallbackEnabled,
        }),
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setApiKey('');
        setFeedback({ type: 'success', text: 'Provider connection saved successfully!' });
        await loadData();
      } else {
        setFeedback({ type: 'error', text: data.message || 'Failed to save provider connection.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while saving provider connection.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/providers/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        setProviders((prev) => prev.filter((p) => p.id !== id));
        setFeedback({ type: 'success', text: 'Provider deleted.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Failed to delete provider.' });
    }
  };

  const handleTest = async (id: number) => {
    setTestingId(id);
    try {
      const res = await fetch(`/api/providers/${id}/test`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok && data.success && data.isValid) {
        setProviders((prev) => prev.map((p) => (p.id === id ? { ...p, isValid: true, lastValidatedAt: new Date().toISOString() } : p)));
        setFeedback({ type: 'success', text: 'Connection test passed successfully!' });
      } else {
        setProviders((prev) => prev.map((p) => (p.id === id ? { ...p, isValid: false, lastValidatedAt: new Date().toISOString() } : p)));
        setFeedback({ type: 'error', text: data.message || 'Connection test failed.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error during connection test.' });
    } finally {
      setTestingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs animate-fadeIn">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Bring Your Own API Key (BYOK) Providers"
        className="bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] rounded-2xl shadow-xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden text-[#1C1D1F] dark:text-[#F2F2EF]"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E2DB] dark:border-[#2A2D32] bg-[#F7F7F4] dark:bg-[#161719]">
          <div className="flex items-center space-x-2.5">
            <div className="h-8 w-8 rounded-lg bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 border border-[#0F766E]/25 dark:border-[#2DD4BF]/25 text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center">
              <Key className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Bring Your Own API Key (BYOK)</h2>
              <p className="text-[11px] text-[#5C5E64] dark:text-[#A1A5AC]">
                Connect custom LLM providers with secure server-side AES-256-GCM encryption
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close provider settings"
            className="p-1.5 rounded-lg text-[#84878E] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] hover:bg-[#EFEFEA] dark:hover:bg-[#25282C] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`p-3 rounded-xl border text-xs font-medium ${
                feedback.type === 'error'
                  ? 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
                  : 'bg-[#0F766E]/10 dark:bg-[#2DD4BF]/10 border-[#0F766E]/25 dark:border-[#2DD4BF]/25 text-[#0F766E] dark:text-[#2DD4BF]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Saved Provider Connections List */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-[#84878E] uppercase tracking-wider">
              Connected Providers ({providers.length})
            </h3>
            {loading ? (
              <div className="text-center py-6 text-xs text-[#84878E] font-mono animate-pulse">
                Loading saved connections...
              </div>
            ) : providers.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32] text-center text-xs text-[#84878E]">
                No custom provider keys configured yet. Add one below.
              </div>
            ) : (
              <div className="space-y-2.5">
                {providers.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-xl bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32] flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-semibold">{p.providerName}</span>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                            p.isValid
                              ? 'bg-[#0F766E]/10 text-[#0F766E] dark:bg-[#2DD4BF]/12 dark:text-[#2DD4BF]'
                              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {p.isValid ? 'Valid' : 'Needs Test'}
                        </span>
                        {p.isFallbackEnabled && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            Fallback Active
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#5C5E64] dark:text-[#A1A5AC] font-mono truncate">
                        Key: {p.apiKeyMasked} · Model: {p.defaultModel}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        type="button"
                        disabled={testingId === p.id}
                        onClick={() => handleTest(p.id)}
                        className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[#EFEFEA] dark:bg-[#25282C] hover:bg-[#E2E2DB] dark:hover:bg-[#2F3338] transition-colors cursor-pointer flex items-center space-x-1"
                      >
                        <RefreshCw className={`h-3 w-3 ${testingId === p.id ? 'animate-spin' : ''}`} />
                        <span>Test</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        aria-label={`Delete ${p.providerName} connection`}
                        className="p-1.5 rounded-lg text-[#84878E] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add / Configure Provider Form */}
          <form onSubmit={handleSave} className="space-y-4 pt-3 border-t border-[#E2E2DB] dark:border-[#2A2D32]">
            <h3 className="text-xs font-semibold text-[#84878E] uppercase tracking-wider flex items-center space-x-1.5">
              <Plus className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
              <span>Add or Replace Provider Key</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="provider-select" className="text-xs font-medium text-[#5C5E64] dark:text-[#A1A5AC]">
                  Select Provider
                </label>
                <select
                  id="provider-select"
                  value={selectedProviderId}
                  onChange={(e) => setSelectedProviderId(e.target.value)}
                  className="w-full h-9 mt-1 px-2.5 rounded-xl bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32] text-xs text-[#1C1D1F] dark:text-[#F2F2EF] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                >
                  {catalog.map((c) => (
                    <option key={c.providerId} value={c.providerId}>
                      {c.providerName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="api-key-input" className="text-xs font-medium text-[#5C5E64] dark:text-[#A1A5AC]">
                  API Key (Encrypted server-side)
                </label>
                <input
                  id="api-key-input"
                  type="password"
                  autoComplete="off"
                  placeholder="e.g. sk-or-v1-..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full h-9 mt-1 px-3 rounded-xl bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32] text-xs text-[#1C1D1F] dark:text-[#F2F2EF] placeholder-[#84878E] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                />
              </div>
            </div>

            {activeCatalogEntry?.isCustomUrlAllowed && (
              <div>
                <label htmlFor="base-url-input" className="text-xs font-medium text-[#5C5E64] dark:text-[#A1A5AC]">
                  Custom Base URL (SSRF Protected HTTPS)
                </label>
                <input
                  id="base-url-input"
                  type="url"
                  placeholder={activeCatalogEntry.defaultBaseUrl}
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  className="w-full h-9 mt-1 px-3 rounded-xl bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32] text-xs text-[#1C1D1F] dark:text-[#F2F2EF] placeholder-[#84878E] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="default-model-input" className="text-xs font-medium text-[#5C5E64] dark:text-[#A1A5AC]">
                  Default Model ID
                </label>
                <select
                  id="default-model-input"
                  value={defaultModel}
                  onChange={(e) => setDefaultModel(e.target.value)}
                  className="w-full h-9 mt-1 px-2.5 rounded-xl bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32] text-xs text-[#1C1D1F] dark:text-[#F2F2EF] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                >
                  {activeCatalogEntry?.models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center pt-5">
                <label className="flex items-center space-x-2 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={isFallbackEnabled}
                    onChange={(e) => setIsFallbackEnabled(e.target.checked)}
                    className="rounded border-[#E2E2DB] dark:border-[#2A2D32] text-[#0F766E] dark:text-[#2DD4BF] focus:ring-0"
                  />
                  <span>Enable for automatic AI fallback routing</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end pt-3">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] dark:bg-[#20B2AA] dark:hover:bg-[#2DD4BF] text-white dark:text-[#0B1313] text-xs font-semibold shadow-xs transition-colors flex items-center space-x-1.5 cursor-pointer disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>{saving ? 'Saving & Encrypting...' : 'Save Provider Key'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
