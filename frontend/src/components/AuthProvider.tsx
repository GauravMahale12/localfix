"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, ApiError, getToken, setToken, TOKEN_KEY } from "@/lib/api";

export type Role = "CUSTOMER" | "PROVIDER" | "ADMIN";

export type User = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  createdAt: string;
};

type AuthState = {
  user: User | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On every page load, check whether the saved token is still valid
  useEffect(() => {
    let cancelled = false;

    async function restore() {
      if (!getToken()) {
        if (!cancelled) setLoading(false);
        return;
      }
      try {
        const data = await api<{ user: User }>("/api/auth/me");
        if (!cancelled) setUser(data.user);
      } catch (e) {
        // An expired or invalid token means logged out. A network error keeps the token.
        if (e instanceof ApiError && e.status === 401) setToken(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  // Another tab logged in, switched account or logged out: follow it, so this tab never
  // shows one person while sending requests as another
  useEffect(() => {
    let cancelled = false;

    async function onStorage(e: StorageEvent) {
      if (e.key !== null && e.key !== TOKEN_KEY) return;
      if (!getToken()) {
        setUser(null);
        return;
      }
      try {
        const data = await api<{ user: User }>("/api/auth/me");
        if (!cancelled) setUser(data.user);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401 && !cancelled) {
          setToken(null);
          setUser(null);
        }
      }
    }

    const handler = (e: StorageEvent) => void onStorage(e);
    window.addEventListener("storage", handler);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", handler);
    };
  }, []);

  const login = useCallback((token: string, nextUser: User) => {
    setToken(token);
    setUser(nextUser);
    setLoading(false);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}