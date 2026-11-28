import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, ApiError, setUnauthorizedHandler } from "@/api/client";
import type { Me, SessionInfo } from "@/api/types";

type State =
  | { status: "loading" }
  | { status: "signedOut"; expired?: boolean }
  | { status: "signedIn"; session: SessionInfo; me: Me };

type Ctx = {
  state: State;
  /** Re-reads /api/auth/session and /api/hr/me (call after sign-in, password change, pull to refresh). */
  refresh: () => Promise<void>;
  /** Raw /api/auth/session response from the last refresh, for diagnosing sign-in problems. */
  lastSession: unknown;
  /** Raw /api/hr/me response from the last refresh. */
  lastMe: unknown;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Ctx | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [lastSession, setLastSession] = useState<unknown>(null);
  const [lastMe, setLastMe] = useState<unknown>(null);

  const refresh = useCallback(async () => {
    try {
      const session = await api<SessionInfo>("/api/auth/session");
      // Signed-out callers may get 200 with no user; treat that as signed out.
      setLastSession(session);
      const s: any = session;
      if (!s || !(s.user || s.id || s.userId || s.email)) { setState({ status: "signedOut" }); return; }
      const raw = await api<any>("/api/hr/me");
      // Tolerate a bare employee object or a missing "employee" key.
      setLastMe(raw);
      const me: Me = raw && "employee" in raw ? raw : raw && raw.id ? { employee: raw } : { employee: null, ...(raw ?? {}) };
      if (!me.employee || !(me.employee as any).id) me.employee = null;
      setState({ status: "signedIn", session, me });
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setState({ status: "signedOut" });
      else throw e;
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {}
    setState({ status: "signedOut" });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setState({ status: "signedOut", expired: true }));
    refresh().catch(() => setState({ status: "signedOut" }));
    return () => setUnauthorizedHandler(null);
  }, [refresh]);

  const value = useMemo(() => ({ state, refresh, signOut, lastSession, lastMe }), [state, refresh, signOut, lastSession, lastMe]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const c = useContext(SessionContext);
  if (!c) throw new Error("useSession outside SessionProvider");
  return c;
}

/** The signed-in employee, or null. Only call inside (app) screens. */
export function useMe(): Me {
  const { state } = useSession();
  if (state.status !== "signedIn") throw new Error("not signed in");
  return state.me;
}
