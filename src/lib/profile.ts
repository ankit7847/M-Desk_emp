import { useCallback } from "react";
import { api, ApiError } from "@/api/client";
import { useMe } from "@/auth/session";
import { useLoad } from "@/lib/useLoad";

/**
 * The signed-in employee's full record. GET /api/profile is the self view (bank and ID numbers come masked);
 * older backends don't have it, so a 404 falls back to the employee already loaded from /api/hr/me.
 * TODO(api): confirm key names in the /api/profile response (employee, profileChangeRequests, assets).
 */
export function useProfile() {
  const me = useMe();
  const load = useCallback(
    () => api<any>("/api/profile").catch((e) => { if (e instanceof ApiError && e.status === 404) return null; throw e; }),
    [],
  );
  const { data, error, loading, reload } = useLoad(load);
  const employee: Record<string, any> = { ...(me.employee ?? {}), ...(data?.employee ?? {}) };
  const assets: any[] = Array.isArray(data?.assets) ? data.assets : [];
  const changes: any[] = Array.isArray(data?.profileChangeRequests) ? data.profileChangeRequests : [];
  return { employee, assets, changes, error, loading, reload };
}

/** Show only the last 4 characters of an account or ID number, unless the server already masked it. */
export function mask(v?: string | null): string {
  if (!v) return "";
  return /[X•*]/i.test(v) ? v : `•••• ${v.slice(-4)}`;
}
