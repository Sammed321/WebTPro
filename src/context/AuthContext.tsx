import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../lib/api';
import type { DemoPersonaKey, LearningMode, User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (payload: Parameters<typeof api.auth.signup>[0]) => Promise<User>;
  loginDemo: (persona?: DemoPersonaKey) => Promise<User>;
  resetDemo: (persona?: DemoPersonaKey) => Promise<User>;
  loginGoogleDemo: (email: string, name: string) => Promise<{ user: User; notice?: string }>;
  updateProfile: (payload: Partial<User>) => Promise<User>;
  setLearningMode: (mode: LearningMode) => Promise<User>;
  setUserDirect: (user: User) => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.auth.me();
      setUser(res.user);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await api.auth.login({ email, password });
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const signup = async (payload: Parameters<typeof api.auth.signup>[0]) => {
    const res = await api.auth.signup(payload);
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const loginDemo = async (persona: DemoPersonaKey = 'intermediate') => {
    const res = await api.auth.demoLogin(persona);
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const resetDemo = async (persona?: DemoPersonaKey) => {
    const res = await api.auth.resetDemo(persona);
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const loginGoogleDemo = async (email: string, name: string) => {
    const res = await api.auth.googleDemo({ email, name });
    setStoredToken(res.token);
    setUser(res.user);
    return { user: res.user, notice: res.notice };
  };

  const updateProfile = async (payload: Partial<User>) => {
    const res = await api.auth.updateProfile(payload);
    setUser(res.user);
    return res.user;
  };

  const setLearningMode = async (mode: LearningMode) => {
    const res = await api.auth.setLearningMode(mode);
    setUser(res.user);
    return res.user;
  };

  const setUserDirect = (nextUser: User) => {
    setUser(nextUser);
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        signup,
        loginDemo,
        resetDemo,
        loginGoogleDemo,
        updateProfile,
        setLearningMode,
        setUserDirect,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
