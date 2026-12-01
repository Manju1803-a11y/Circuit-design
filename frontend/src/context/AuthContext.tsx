import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { safeStorage } from '../api/storage';
import { AuthUser } from '../types/erp';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = safeStorage.getItem('trivector_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    apiClient
      .get('/auth/me')
      .then((res) => setUser(res.data.data))
      .catch(() => {
        safeStorage.removeItem('trivector_access_token');
        safeStorage.removeItem('trivector_refresh_token');
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await apiClient.post('/auth/login', { email, password });
    const { accessToken, refreshToken, user: userData } = res.data.data;
    safeStorage.setItem('trivector_access_token', accessToken);
    safeStorage.setItem('trivector_refresh_token', refreshToken);
    setUser(userData);
  };

  const logout = async () => {
    const refreshToken = safeStorage.getItem('trivector_refresh_token');
    try {
      await apiClient.post('/auth/logout', { refreshToken });
    } catch {
      // ignore logout error if token expired
    }
    safeStorage.removeItem('trivector_access_token');
    safeStorage.removeItem('trivector_refresh_token');
    setUser(null);
  };

  const hasPermission = (perm: string) => {
    if (!user) return false;
    if (user.roleSlug === 'super_admin') return true;
    return user.permissions.includes(perm);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
