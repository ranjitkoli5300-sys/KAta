import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import api, { getApiErrorMessage, setCsrfToken } from '../services/api.ts';
import type { User } from '../types.ts';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ProfilePayload {
  name: string;
  profileImage?: string;
}

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  registerAccount: (payload: RegisterPayload) => Promise<User>;
  loginAccount: (payload: LoginPayload) => Promise<User>;
  loginWithGoogle: (credential: string) => Promise<User>;
  updateProfile: (payload: ProfilePayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get<{ user: User; csrfToken?: string }>('/auth/me');
      setUser(res.data.user);
      if (res.data.csrfToken) setCsrfToken(res.data.csrfToken);
      return res.data.user;
    } catch (err) {
      setUser(null);
      if (!axios.isAxiosError(err) || err.response?.status !== 401) {
        toast.error(getApiErrorMessage(err, 'Unable to verify your sign-in session.'));
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const csrfRes = await api.get('/auth/csrf-token');
        if (active && csrfRes.data?.csrfToken) {
          setCsrfToken(csrfRes.data.csrfToken);
        }
      } catch {
        // Ignore initial CSRF prefetch failure if backend is offline
      }
      if (active) {
        await refreshUser();
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshUser]);

  const registerAccount = async (payload: RegisterPayload) => {
    const res = await api.post<{ user: User; csrfToken?: string }>('/auth/register', payload);
    setUser(res.data.user);
    if (res.data.csrfToken) setCsrfToken(res.data.csrfToken);
    return res.data.user;
  };

  const loginAccount = async (payload: LoginPayload) => {
    const res = await api.post<{ user: User; csrfToken?: string }>('/auth/login', payload);
    setUser(res.data.user);
    if (res.data.csrfToken) setCsrfToken(res.data.csrfToken);
    return res.data.user;
  };

  const loginWithGoogle = async (credential: string) => {
    const res = await api.post<{ user: User; csrfToken?: string }>('/auth/google', { credential });
    setUser(res.data.user);
    if (res.data.csrfToken) setCsrfToken(res.data.csrfToken);
    return res.data.user;
  };

  const updateProfile = async (payload: ProfilePayload) => {
    const res = await api.put<{ user: User }>('/auth/profile', payload);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        registerAccount,
        loginAccount,
        loginWithGoogle,
        updateProfile,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
