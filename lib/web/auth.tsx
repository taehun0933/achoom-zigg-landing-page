"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { fetchMe, getToken, setToken, type MeDto } from "./api";

interface AuthCtx {
  ready: boolean; // localStorage 확인 끝 (SSR·첫 렌더는 false)
  token: string | null;
  me: MeDto | null;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({
  ready: false,
  token: null,
  me: null,
  logout: () => {},
  refreshMe: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setTok] = useState<string | null>(null);
  const [me, setMe] = useState<MeDto | null>(null);

  const refreshMe = useCallback(async () => {
    if (!getToken()) {
      setMe(null);
      return;
    }
    try {
      setMe(await fetchMe());
    } catch {
      /* 401 이면 api 가 토큰을 지운다 */
    }
  }, []);

  useEffect(() => {
    const sync = () => {
      const t = getToken();
      setTok(t);
      if (!t) setMe(null);
      setReady(true);
    };
    sync();
    window.addEventListener("zigg-auth", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("zigg-auth", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (token) void refreshMe();
  }, [token, refreshMe]);

  const logout = useCallback(() => setToken(null), []);

  return (
    <Ctx.Provider value={{ ready, token, me, logout, refreshMe }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);

/** 로그인 후 돌아갈 경로 — 같은 사이트 내부 경로만 허용 (오픈 리다이렉트 방지) */
export function safeNext(next: string | null | undefined, fallback = "/my") {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}
