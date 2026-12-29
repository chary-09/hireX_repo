import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { STORAGE_KEYS } from '../utils/constants.js';
import * as authService from '../services/authService.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      return token && saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN) || null);
  const [initializing, setInitializing] = useState(() => Boolean(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)));
  const [loading, setLoading] = useState(false);

  // Validate persisted JWT token against FastAPI on startup
  useEffect(() => {
    let active = true;
    const savedToken = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!savedToken) {
      setInitializing(false);
      return undefined;
    }
    authService
      .getCurrentUser()
      .then((me) => {
        if (!active) return;
        setUser(me);
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(me));
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setToken(null);
        localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      })
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Listen for 401 responses emitted by Axios interceptor
  useEffect(() => {
    function handleUnauthorized() {
      setUser(null);
      setToken(null);
    }
    window.addEventListener('iot:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('iot:unauthorized', handleUnauthorized);
  }, []);

  const persistSession = useCallback((result) => {
    const nextToken = result?.access_token;
    const nextUser = result?.user;
    if (nextToken) {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, nextToken);
      setToken(nextToken);
    }
    if (nextUser) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(nextUser));
      setUser(nextUser);
    }
    return result;
  }, []);

  const login = useCallback(
    async (credentials) => {
      setLoading(true);
      try {
        const result = await authService.login(credentials);
        return persistSession(result);
      } finally {
        setLoading(false);
      }
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      setLoading(true);
      try {
        const result = await authService.register(payload);
        return persistSession(result);
      } finally {
        setLoading(false);
      }
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      await authService.logout();
    } finally {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      setToken(null);
      setUser(null);
      setLoading(false);
    }
  }, []);

  const updateProfile = useCallback(async (updates) => {
    const next = await authService.updateProfile(updates);
    setUser(next);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(next));
    return next;
  }, []);

  const changePassword = useCallback(async (payload) => {
    return authService.changePassword(payload);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      initializing,
      loading,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
    }),
    [user, token, initializing, loading, login, register, logout, updateProfile, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
