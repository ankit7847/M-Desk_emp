import type { ClockState, Punch } from "@/api/types";
import { fmtTime } from "./format";

// TODO(api): confirm punch field names against GET /api/hr/me/clock (design p.07). Tolerant for now.
export const punchAt = (p: Punch) => p.at ?? p.punchedAt ?? "";
export const punchAction = (p: Punch) => String(p.action ?? p.type ?? "").toUpperCase();

/** In / Out / Worked for one day from the day's punches. */
export function clockSummary(c: ClockState): { in: string | null; out: string | null; worked: string | null } {
  const punches = (c.punches ?? []).filter((p) => punchAt(p));
  const ins = punches.filter((p) => punchAction(p) === "IN");
  const outs = punches.filter((p) => punchAction(p) === "OUT");
  const first = ins.length ? punchAt(ins[0]) : c.today?.in ?? null;
  const last = outs.length ? punchAt(outs[outs.length - 1]) : c.today?.out ?? null;
  let worked: string | null = null;
  if (first) {
    const end = last ? new Date(last).getTime() : Date.now();
    const mins = Math.max(0, Math.round((end - new Date(first).getTime()) / 60000));
    worked = `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")}`;
  }
  return { in: first ? fmtTime(first) : null, out: last ? fmtTime(last) : null, worked };
}
