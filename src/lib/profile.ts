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

export type Address = { address1: string; address2: string; address3: string; postalCode: string; city: string; state: string; country: string };

/**
 * Normalise an address that may come as an object (several key spellings) or as one free-text string.
 * TODO(api): confirm the presentAddress / permanentAddress shape in GET /api/profile.
 */
export function toAddress(raw: any): Address {
  if (typeof raw === "string") return { address1: raw, address2: "", address3: "", postalCode: "", city: "", state: "", country: "" };
  const r = raw ?? {};
  const s = (...v: any[]) => String(v.find((x) => x != null && x !== "") ?? "");
  return {
    address1: s(r.address1, r.line1, r.addressLine1),
    address2: s(r.address2, r.line2, r.addressLine2),
    address3: s(r.address3, r.line3, r.addressLine3),
    postalCode: s(r.postalCode, r.pincode, r.pinCode, r.zip),
    city: s(r.city),
    state: s(r.state),
    country: s(r.country),
  };
}

export type Emergency = { name: string; relationship: string; phone: string };

/**
 * Emergency contact: an object, or (older backend) one free-text "name and number" string, kept whole in `name`.
 * TODO(api): confirm the emergencyContact shape in GET /api/profile.
 */
export function toEmergency(raw: any): Emergency {
  if (typeof raw === "string") return { name: raw, relationship: "", phone: "" };
  const r = raw ?? {};
  return { name: String(r.name ?? r.contactPerson ?? ""), relationship: String(r.relationship ?? r.relation ?? ""), phone: String(r.phone ?? r.mobile ?? "") };
}

/** Show only the last 4 characters of an account or ID number, unless the server already masked it. */
export function mask(v?: string | null): string {
  if (!v) return "";
  return /[X•*]/i.test(v) ? v : `•••• ${v.slice(-4)}`;
}
