"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { AuthUser } from "@/lib/auth";
import { getSession, setSession, logout as authLogout, updateUser } from "@/lib/auth";

type AuthContextValue = {
  user: AuthUser | null;
  ready: boolean;
  refresh: () => void;
  logout: () => void;
  isAdmin: boolean;
  updateProfile: (updates: Partial<AuthUser>) => void;
};

const AuthContext = createContext<AuthContextValue>({
  user: null,
  ready: false,
  refresh: () => { },
  logout: () => { },
  isAdmin: false,
  updateProfile: () => { },
});

// Installed at module-evaluation time (not inside a useEffect) so it is in
// place before any descendant component's mount-time effects fire - React
// runs child effects before parent effects, so patching fetch from inside
// AuthProvider's own useEffect would miss requests fired by children on
// initial mount.
if (typeof window !== "undefined" && !(window as any).__mstFetchPatched) {
  (window as any).__mstFetchPatched = true;
  const originalFetch = window.fetch;
  window.fetch = async function (input, init) {
    const response = await originalFetch(input, init);
    if (response.status === 401) {
      const url =
        typeof input === "string"
          ? input
          : input instanceof Request
            ? input.url
            : input.toString();
      const isAuthFlowEndpoint = /\/api\/auth\/(login|register|forgot-password|clear-session)/.test(url);
      const isSessionProbe = !getSession() && /\/api\/me(\?|$)/.test(url);
      if (!isAuthFlowEndpoint && !isSessionProbe && window.location.pathname !== "/login" && window.location.pathname !== "/register") {
        authLogout();
        window.location.href = "/login";
      }
    }
    return response;
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(() => {
    setUser(getSession());
  }, []);

  useEffect(() => {
    const current = getSession();
    if (current) {
      setUser(current);
      setReady(true);
      return;
    }

    let cancelled = false;
    const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
    const token = typeof window !== "undefined" ? localStorage.getItem("admin-token") : null;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    fetch(`${baseURL}/api/me`, {
      method: "GET",
      credentials: "include",
      headers,
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json().catch(() => null);
        return data?.user || null;
      })
      .then((apiUser) => {
        if (!cancelled && apiUser) {
          setSession(apiUser);
          setUser(getSession());
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setReady(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const logout = useCallback(() => {
    authLogout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    (updates: Partial<AuthUser>) => {
      if (user) {
        updateUser(user.id, updates);
        refresh();
      }
    },
    [user, refresh]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        ready,
        refresh,
        logout,
        isAdmin: user ? (() => {
          const r = user.role?.toLowerCase();
          return r === "admin" || r === "s_admin" || r === "superadmin" || r === "super_admin" || r === "super-admin" || r === "super admin";
        })() : false,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
