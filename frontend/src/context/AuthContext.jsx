import React, { createContext, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'medislot_auth';

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.role) return parsed;
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(() => {
    const stored = readStoredAuth();
    if (stored) return stored;
    return {
      user: { name: 'Aarav Joshi', email: 'patient@medislot.com', role: 'patient' },
      token: 'preview-patient-token',
      role: 'patient',
    };
  });

  function login({ user, token }) {
    const next = {
      user,
      token,
      role: user?.role || 'patient',
    };
    setAuthState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  }

  function logout() {
    const empty = { user: null, token: null, role: null };
    setAuthState(empty);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage remove errors
    }
  }

  function switchPreviewRole(nextRole) {
    const nextUser =
      nextRole === 'doctor'
        ? { name: 'Dr. Ananya Mehta', email: 'doctor@medislot.com', role: 'doctor' }
        : { name: 'Aarav Joshi', email: 'patient@medislot.com', role: 'patient' };
    login({
      user: nextUser,
      token: `preview-${nextRole}-token`,
    });
  }

  const value = useMemo(
    () => ({
      user: authState.user,
      token: authState.token,
      role: authState.role,
      login,
      logout,
      switchPreviewRole,
    }),
    [authState]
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
