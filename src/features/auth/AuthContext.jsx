import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  authApi,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../../lib/api';
import { AuthContext } from './authContextObject';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredToken()));

  const refreshMe = useCallback(async (overrideToken) => {
    const activeToken = overrideToken ?? getStoredToken();
    if (!activeToken) {
      setUser(null);
      setToken(null);
      setIsLoading(false);
      return null;
    }

    setIsLoading(true);
    try {
      const response = await authApi.me(activeToken);
      const nextUser = response?.user ?? null;
      setUser(nextUser);
      setToken(activeToken);
      return nextUser;
    } catch {
      clearStoredToken();
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const stored = getStoredToken();
    if (!stored) {
      return;
    }

    let cancelled = false;
    authApi
      .me(stored)
      .then((response) => {
        if (!cancelled) {
          setUser(response?.user ?? null);
          setToken(stored);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredToken();
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const response = await authApi.login(email, password);
    const nextToken = response?.token;
    const nextUser = response?.user ?? null;

    if (!nextToken || !nextUser) {
      throw new Error('Unexpected authentication response from server.');
    }

    setStoredToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    const activeToken = getStoredToken();
    try {
      if (activeToken) {
        await authApi.logout(activeToken);
      }
    } catch {
      // Ignore logout API errors so local session always clears cleanly
    } finally {
      clearStoredToken();
      setToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(user && token),
      isAdmin: user?.role === 'admin',
      isCashier: user?.role === 'cashier',
      login,
      logout,
      refreshMe,
    }),
    [user, token, isLoading, login, logout, refreshMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
