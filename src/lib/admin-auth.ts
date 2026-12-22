'use client';

import { create } from 'zustand';

interface AdminAuthState {
  isAuthenticated: boolean;
  isChecking: boolean;
  loginError: string | null;
  lockoutRemainingMs: number | null;
  login: (password: string) => Promise<{ success: boolean; error?: string; lockoutRemainingMs?: number }>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
}

const IDLE_TIMEOUT = 30 * 60 * 1000;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let activityHandler: (() => void) | null = null;

function stopIdleTimer() {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = null;
  if (activityHandler && typeof window !== 'undefined') {
    ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'].forEach((event) =>
      window.removeEventListener(event, activityHandler!)
    );
  }
  activityHandler = null;
}

function startIdleTimer(onIdle: () => void) {
  if (typeof window === 'undefined') return;
  stopIdleTimer();
  const resetTimer = () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(onIdle, IDLE_TIMEOUT);
  };
  activityHandler = resetTimer;
  ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'].forEach((event) =>
    window.addEventListener(event, resetTimer, { passive: true })
  );
  resetTimer();
}

export const useAdminAuth = create<AdminAuthState>((set, get) => ({
  isAuthenticated: false,
  isChecking: true,
  loginError: null,
  lockoutRemainingMs: null,

  login: async (password: string) => {
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        set({ isAuthenticated: true, loginError: null, lockoutRemainingMs: null });
        startIdleTimer(() => { void get().logout(); });
        return { success: true };
      }
      const error = data.error || 'Login failed';
      set({ loginError: error, lockoutRemainingMs: data.lockoutRemainingMs || null });
      return { success: false, error, lockoutRemainingMs: data.lockoutRemainingMs };
    } catch {
      const error = 'Network error — the server may still be starting up, please try again in a moment';
      set({ loginError: error });
      return { success: false, error };
    }
  },

  logout: async () => {
    try {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
    } catch {
      // Clear local UI state even if the logout request cannot reach the server.
    }
    stopIdleTimer();
    set({ isAuthenticated: false, isChecking: false, loginError: null, lockoutRemainingMs: null });
  },

  checkSession: async () => {
    try {
      const res = await fetch('/api/admin/auth/validate', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        set({ isAuthenticated: true, isChecking: false });
        startIdleTimer(() => { void get().logout(); });
      } else {
        stopIdleTimer();
        set({ isAuthenticated: false, isChecking: false });
      }
    } catch {
      set({ isChecking: false });
    }
  },
}));
