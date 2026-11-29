/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User } from '../types/index.js';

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

export async function loginUser(email: string, password: string):Promise<{ success: boolean; message: string; user?: User }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      credentials: 'include',
    });
    const data = await res.json();
    return data;
  } catch (error: any) {
    return { success: false, message: error.message || 'Network error during login' };
  }
}

export async function signupUser(name: string, email: string, password: string): Promise<{ success: boolean; message: string; user?: User }> {
  try {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
      credentials: 'include',
    });
    const data = await res.json();
    return data;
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
  } catch (error) {
    return false;
  }
}
