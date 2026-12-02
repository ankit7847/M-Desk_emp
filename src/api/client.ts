import { File } from "expo-file-system";
import { Platform } from "react-native";
import { API_URL } from "@/config";

/** Error from the M-Desk API: { error: { code, message } }. The message is written for people; show it as is. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | undefined>;
type Options = { method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"; query?: Query; json?: unknown; form?: FormData };

let onUnauthorized: (() => void) | null = null;
/** The session provider registers here so any 401 sends the user to sign-in (screen A-08). */
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

function url(path: string, query?: Query) {
  const q = query
    ? Object.entries(query)
        .filter(([, v]) => v !== undefined && v !== "")
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join("&")
    : "";
  return `${API_URL}${path}${q ? `?${q}` : ""}`;
}

async function parseError(res: Response): Promise<ApiError> {
  let body: any = null;
  try {
    body = await res.json();
  } catch {}
  const e = body?.error;
  const fallback =
  res.status === 429 ? "Too many attempts. Please wait a few minutes and try again."
  : res.status === 503 || res.status === 504 ? "The server is waking up. Please try again in a moment."
  : `Request failed (${res.status})`;
return new ApiError(res.status, e?.code ?? "ERROR", e?.message ?? fallback, e?.fields);
}

/** JSON call. Cookie session: credentials "include" keeps the mdesk_session cookie in the native cookie store. */
export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const res = await fetch(url(path, opts.query), {
    method: opts.method ?? (opts.json || opts.form ? "POST" : "GET"),
    credentials: "include",
    headers: opts.form ? undefined : opts.json !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: opts.form ?? (opts.json !== undefined ? JSON.stringify(opts.json) : undefined),
  });
  if (res.status === 401 && !path.startsWith("/api/auth/")) onUnauthorized?.();
  if (!res.ok) throw await parseError(res);
  if (res.status === 204) return undefined as T;
  const body = await res.json();
  return (body && typeof body === "object" && "data" in body ? body.data : body) as T;
}

/** Raw response, for file downloads (payslip PDF, letters, receipts). */
export async function apiRaw(path: string, query?: Query): Promise<Response> {
  const res = await fetch(url(path, query), { credentials: "include" });
  if (res.status === 401) onUnauthorized?.();
  if (!res.ok) throw await parseError(res);
  return res;
}

/**
 * Multipart file field.
 * Native: RN's fetch (expo/fetch) rejects {uri,name,type} parts, but expo-file-system's File is a real Blob.
 * Web: expo-file-system's File has no filesystem to read, so fetch the (blob:/data:) URI into a real Blob.
 */
export async function filePart(uri: string, name: string, type: string): Promise<Blob> {
  if (Platform.OS === "web") {
    const blob = await (await fetch(uri)).blob();
    try {
      return new (globalThis as any).File([blob], name, { type: type || blob.type || "application/octet-stream" });
    } catch {
      return blob;
    }
  }
  return new File(uri) as unknown as Blob;
}
