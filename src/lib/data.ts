/** Pull an array out of a response that may be a bare array or { key: [...] } (keys tried in order). */
export function listOf<T = any>(raw: any, ...keys: string[]): T[] {
  if (Array.isArray(raw)) return raw;
  for (const k of keys) if (Array.isArray(raw?.[k])) return raw[k];
  return [];
}
export const cap = (s?: string) => (s ?? "").replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());
