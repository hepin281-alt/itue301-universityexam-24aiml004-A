import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'medislot_auth';

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.token && parsed.user) {
      return {
        user: parsed.user,
        token: parsed.token,
        role: parsed.user.role || parsed.role || null,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(
    () => readStoredAuth() || { user: null, token: null, role: null }
  );

  const login = useCallback(({ user, token }) => {
    const next = {
      user,
      token,
      role: user?.role || null,
    };
    setAuthState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const logout = useCallback(() => {
    const empty = { user: null, token: null, role: null };
    setAuthState(empty);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage remove errors
    }
  }, []);

  const value = useMemo(
    () => ({
      user: authState.user,
      token: authState.token,
      role: authState.role,
      login,
      logout,
    }),
    [authState, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
