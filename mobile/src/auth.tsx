import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { api, setApiToken, setUnauthorizedHandler } from "./api";
import type { LoginResponse, User } from "./types";

const TOKEN_KEY = "cf_token";
const USER_KEY = "cf_user";

interface AuthContextValue {
  user: User | null;
  ready: boolean;
  signIn(email: string, password: string): Promise<void>;
  register(name: string, email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const clear = useCallback(async () => {
    setApiToken(null);
    setUser(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    await SecureStore.deleteItemAsync(USER_KEY).catch(() => {});
  }, []);

  // Restaura a sessão salva
  useEffect(() => {
    (async () => {
      try {
        const [t, u] = await Promise.all([SecureStore.getItemAsync(TOKEN_KEY), SecureStore.getItemAsync(USER_KEY)]);
        if (t && u) {
          setApiToken(t);
          setUser(JSON.parse(u) as User);
        }
      } catch {
        // sessão corrompida: segue deslogado
      } finally {
        setReady(true);
      }
    })();
  }, []);

  // Token expirado/inválido (401) derruba a sessão
  useEffect(() => {
    setUnauthorizedHandler(() => { void clear(); });
    return () => setUnauthorizedHandler(null);
  }, [clear]);

  const signIn = useCallback(async (email: string, password: string) => {
    const r = await api<LoginResponse>("/auth/login", { method: "POST", body: { email, password } });
    setApiToken(r.token);
    setUser(r.user);
    await SecureStore.setItemAsync(TOKEN_KEY, r.token);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(r.user));
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    await api("/auth/register", { method: "POST", body: { name, email, password } });
    await signIn(email, password);
  }, [signIn]);

  const value = useMemo(() => ({ user, ready, signIn, register, signOut: clear }), [user, ready, signIn, register, clear]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return ctx;
}
