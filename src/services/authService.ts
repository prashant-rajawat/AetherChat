/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User } from '../types/index.js';

function extractApiMessage(data: any, fallback: string): string {
  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message;
  }
  const errors = data?.errors;
  if (errors && typeof errors === 'object') {
    for (const key of Object.keys(errors)) {
      if (key === '_errors' && Array.isArray(errors._errors) && errors._errors[0]) {
        return String(errors._errors[0]);
      }
      const fieldErrors = errors[key]?._errors;
      if (Array.isArray(fieldErrors) && fieldErrors[0]) {
        return String(fieldErrors[0]);
      }
    }
  }
  return fallback;
}

export async function checkAuth(): Promise<User | null> {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (!res.ok) return null;
    const data = await res.json();
    return data.success ? data.user : null;
  } catch (error) {
    console.error('Auth check error:', error);
    return null;
  }
}

export async function loginUser(
  email: string,
  password: string
): Promise<{ success: boolean; message: string; user?: User }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      credentials: 'include',
    });
    const data = await res.json();
    return {
      success: Boolean(data.success),
      message: extractApiMessage(data, res.ok ? 'Login successful!' : 'Unable to sign in.'),
      user: data.user,
    };
  } catch (error: any) {
    return { success: false, message: error.message || 'Network error during login' };
  }
}

export async function signupUser(
  name: string,
  email: string,
  password: string
): Promise<{ success: boolean; message: string; user?: User }> {
  try {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
      credentials: 'include',
    });
    const data = await res.json();
    return {
      success: Boolean(data.success),
      message: extractApiMessage(data, res.ok ? 'Account created!' : 'Unable to create account.'),
      user: data.user,
    };
  } catch (error: any) {
    return { success: false, message: error.message || 'Network error during signup' };
  }
}

export async function logoutUser(): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    const data = await res.json();
    return data.success;
  } catch {
    return false;
  }
}
