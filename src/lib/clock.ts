import type { ClockState, Punch } from "@/api/types";
import { fmtTime } from "./format";

const str = (v: unknown) => (v == null ? "" : String(v));
const pick = (o: any, keys: string[]) => {
  for (const k of keys) if (o && o[k] != null && o[k] !== "") return o[k];
  return undefined;
};

// TODO(api): punch field names vary by backend (design p.07). Accept the common spellings.
export const punchAt = (p: Punch) =>
  str(pick(p, ["at", "punchedAt", "punchTime", "time", "timestamp", "createdAt", "recordedAt", "markedAt"]));
export const punchAction = (p: Punch) =>
  str(pick(p, ["action", "type", "punchType", "direction", "kind", "mode"])).toUpperCase();

const looksLikePunch = (x: unknown) => !!x && typeof x === "object" && (!!punchAt(x as Punch) || !!punchAction(x as Punch));

/** Pull the punches out of whatever shape the clock endpoint returns. */
export function punchesOf(c: ClockState): Punch[] {
  if (Array.isArray(c)) return c as Punch[];
  if (!c || typeof c !== "object") return [];
  const named = pick(c as any, ["punches", "todaysPunches", "todayPunches", "records", "logs", "entries", "history", "items", "results", "rows", "data", "clockLogs", "punchLogs", "attendance"]);
  if (Array.isArray(named)) return named as Punch[];
  const today = (c as any).today;
  if (Array.isArray(today?.punches)) return today.punches as Punch[];
  // Last resort: the first array anywhere in the object whose items look like punches.
  for (const v of Object.values(c as any)) {
    if (Array.isArray(v) && v.some(looksLikePunch)) return v as Punch[];
    if (v && typeof v === "object") {
      for (const vv of Object.values(v as any)) if (Array.isArray(vv) && vv.some(looksLikePunch)) return vv as Punch[];
    }
  }
  return [];
}

/** Is there an open IN with no matching OUT (i.e. currently clocked in)? */
export function isClockedIn(c: ClockState | null | undefined): boolean {
  if (!c) return false;
  const status = str(pick(c as any, ["status", "state", "clockStatus", "currentStatus", "attendanceStatus"])).toUpperCase();
  if (/CLOCKED[_\s]?IN|^IN$|OPEN|ACTIVE|PRESENT/.test(status)) return true;
  if ([true].includes((c as any).clockedIn) || [true].includes((c as any).isClockedIn) || [true].includes((c as any).open)) return true;
  const sum = clockSummary(c);
  return !!sum.in && !sum.out;
}

/** In / Out / Worked for one day from the day's punches. */
export function clockSummary(c: ClockState): { in: string | null; out: string | null; worked: string | null } {
  const punches = punchesOf(c).filter((p) => punchAt(p));
  punches.sort((a, b) => punchAt(a).localeCompare(punchAt(b)));
  const ins = punches.filter((p) => punchAction(p) === "IN");
  const outs = punches.filter((p) => punchAction(p) === "OUT");
  const today = (c as any)?.today ?? {};
  const first = ins.length ? punchAt(ins[0]) : pick(today, ["in", "inTime", "firstIn", "clockIn", "checkIn"]) ?? null;
  const last = outs.length ? punchAt(outs[outs.length - 1]) : pick(today, ["out", "outTime", "lastOut", "clockOut", "checkOut"]) ?? null;
  let worked: string | null = null;
  if (first) {
    const end = last ? new Date(last).getTime() : Date.now();
    const mins = Math.max(0, Math.round((end - new Date(first).getTime()) / 60000));
    worked = `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")}`;
  }
  return { in: first ? fmtTime(first) : null, out: last ? fmtTime(last) : null, worked };
}
