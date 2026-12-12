import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { setCsrfToken } from '../services/api.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      if (res.data.csrfToken) setCsrfToken(res.data.csrfToken);
      return res.data.user;
    } catch {
      setUser(null);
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

  const requestRegistrationOtp = async (payload) => {
    const res = await api.post('/auth/register', payload);
    return res.data;
  };

  const requestLoginOtp = async (payload) => {
    const res = await api.post('/auth/login', payload);
    return res.data;
  };

  const resendOtp = async (payload) => {
    const res = await api.post('/auth/resend-otp', payload);
    return res.data;
  };

  const verifyOtp = async (payload) => {
    const res = await api.post('/auth/verify-otp', payload);
    setUser(res.data.user);
    if (res.data.csrfToken) setCsrfToken(res.data.csrfToken);
    return res.data.user;
  };

  const loginWithGoogle = async (credential) => {
    const res = await api.post('/auth/google', { credential });
    setUser(res.data.user);
    if (res.data.csrfToken) setCsrfToken(res.data.csrfToken);
    return res.data.user;
  };

  const updateProfile = async (payload) => {
    const res = await api.put('/auth/profile', payload);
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
        requestRegistrationOtp,
        requestLoginOtp,
        resendOtp,
        verifyOtp,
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
