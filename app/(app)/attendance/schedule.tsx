import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/api/client";
import type { AttendanceRecord, ClockState, Punch } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { fmtTime, todayIST } from "@/lib/format";
import { punchAction, punchAt, punchesOf } from "@/lib/clock";
import { ErrorBox, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

// C-08. One general shift (GS 09:30–18:30) until a roster API exists (GAP-03).
const SHIFT = { code: "GS", name: "General shift", start: "09:30", end: "18:30" };
const DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const addDays = (iso: string, n: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
const dow = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};
const mondayOf = (iso: string) => addDays(iso, -((dow(iso) + 6) % 7));
const hhmm = (s: string) => { const [h, m] = (s || "").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const minOfDay = (iso: string) => { const t = fmtTime(iso); if (t === "--:--") return null; return hhmm(t); };
const fmtDur = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;

function weekLabel(start: string, end: string) {
  const [sy, sm, sd] = start.split("-").map(Number);
  const [ey, em, ed] = end.split("-").map(Number);
  if (sy === ey && sm === em) return `${sd} – ${ed} ${MON[em - 1]} ${ey}`;
  if (sy === ey) return `${sd} ${MON[sm - 1]} – ${ed} ${MON[em - 1]} ${ey}`;
  return `${sd} ${MON[sm - 1]} ${sy} – ${ed} ${MON[em - 1]} ${ey}`;
}

const STATUS: Record<string, { bg: string; fg: string; label: string }> = {
  PRESENT: { bg: colors.okBg, fg: colors.ok, label: "Present" },
  LATE: { bg: colors.warnBg, fg: colors.warn, label: "Late" },
  MISSED: { bg: colors.dangerBg, fg: colors.danger, label: "Missed punch" },
  ABSENT: { bg: colors.dangerBg, fg: colors.danger, label: "Absent" },
  LEAVE: { bg: "#EFE7FB", fg: "#7B3FD0", label: "Leave" },
  HOLIDAY: { bg: "#E0F2EF", fg: "#17A58F", label: "Holiday" },
  INPROGRESS: { bg: colors.okBg, fg: colors.ok, label: "Clocked in" },
  OFF: { bg: "#F1F2ED", fg: colors.muted, label: "Off" },
};

type Day = { iso: string; in: string | null; out: string | null; status: keyof typeof STATUS; note: string };

export default function Schedule() {
  const [weekStart, setWeekStart] = useState(() => mondayOf(todayIST()));
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekEnd = days[6];
  const thisWeek = mondayOf(todayIST());

  const load = useCallback(async () => {
    const months = [...new Set(days.map((d) => d.slice(0, 7)))];
    const parts = await Promise.all(
      months.map(async (month) => {
        const [clock, att] = await Promise.all([
          api<ClockState>("/api/hr/me/clock", { query: { month } }),
          api<{ records?: AttendanceRecord[]; rows?: AttendanceRecord[] } | AttendanceRecord[]>("/api/hr/me/attendance", { query: { month } }).catch(() => [] as AttendanceRecord[]),
        ]);
        const records = Array.isArray(att) ? att : att.records ?? att.rows ?? [];
        return { punches: punchesOf(clock).filter((p) => punchAt(p)), records, shift: (clock as any).shift };
      }),
    );
    return {
      punches: parts.flatMap((p) => p.punches) as Punch[],
      byDate: new Map(parts.flatMap((p) => p.records).map((r) => [r.date.slice(0, 10), String(r.status).toUpperCase()] as const)),
      shift: parts.find((p) => p.shift)?.shift,
    };
    // weekStart drives `days`; re-run when the week changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekStart]);
  const { data, error, loading, reload } = useLoad(load);

  const shiftStart = data?.shift?.start ?? SHIFT.start;
  const shiftEnd = data?.shift?.end ?? SHIFT.end;
  const shiftCode = data?.shift?.name ? String(data.shift.name) : SHIFT.code;
  const startMin = hhmm(shiftStart);
  const endMin = hhmm(shiftEnd);
  const today = todayIST();

  const dayInfo = (iso: string): Day => {
    const dp = (data?.punches ?? []).filter((p) => punchAt(p).slice(0, 10) === iso);
    const ins = dp.filter((p) => punchAction(p) === "IN").sort((a, b) => punchAt(a).localeCompare(punchAt(b)));
    const outs = dp.filter((p) => punchAction(p) === "OUT").sort((a, b) => punchAt(a).localeCompare(punchAt(b)));
    const firstIn = ins[0] ? punchAt(ins[0]) : null;
    const lastOut = outs.length ? punchAt(outs[outs.length - 1]) : null;
    const rec = data?.byDate.get(iso) ?? "";
    const past = iso < today;
    const inMin = firstIn ? minOfDay(firstIn) : null;
    const outMin = lastOut ? minOfDay(lastOut) : null;
    const lateMin = inMin != null && inMin > startMin ? inMin - startMin : 0;
    const otMin = outMin != null && outMin > endMin ? outMin - endMin : 0;

    let status: keyof typeof STATUS = "OFF";
    let note = "";
    if (!firstIn && !lastOut) {
      if (/LEAVE/.test(rec)) { status = "LEAVE"; note = "On leave"; }
      else if (/HOLIDAY/.test(rec)) { status = "HOLIDAY"; note = "Holiday"; }
      else if (/ABSENT/.test(rec)) { status = "ABSENT"; note = "Absent"; }
      else if (past && dow(iso) !== 0) { status = "ABSENT"; note = "Absent"; }
      else { status = "OFF"; note = iso > today ? "Upcoming" : "No shift"; }
    } else if (firstIn && !lastOut) {
      if (past) { status = "MISSED"; note = "Missed punch"; }
      else { status = "INPROGRESS"; note = "Clocked in"; }
    } else {
      if (lateMin > 0) { status = "LATE"; note = `Late ${fmtDur(lateMin)}`; }
      else if (otMin > 0) { status = "PRESENT"; note = `OT ${fmtDur(otMin)}`; }
      else { status = "PRESENT"; note = "On time"; }
    }
    return { iso, in: firstIn ? fmtTime(firstIn) : null, out: lastOut ? fmtTime(lastOut) : null, status, note };
  };

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      {/* week navigator */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: 10, paddingHorizontal: 14 }}>
        <Pressable onPress={() => setWeekStart((w) => addDays(w, -7))} hitSlop={10}><Ionicons name="chevron-back" size={18} color={colors.text} /></Pressable>
        <Txt bold>{weekLabel(weekStart, weekEnd)}</Txt>
        <Pressable onPress={() => weekStart < thisWeek && setWeekStart((w) => addDays(w, 7))} hitSlop={10} disabled={weekStart >= thisWeek}>
          <Ionicons name="chevron-forward" size={18} color={weekStart >= thisWeek ? colors.border : colors.text} />
        </Pressable>
      </View>

      <ErrorBox message={error} />
      {loading && !data ? <Loading /> : null}

      {data ? days.map((iso) => {
        const d = dayInfo(iso);
        const st = STATUS[d.status];
        const isToday = iso === today;
        return (
          <View key={iso} style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: isToday ? colors.primary : colors.border, padding: 14, gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Txt bold>Shift {shiftCode}</Txt>
                <Txt size={11} muted>{SHIFT.name} · {shiftStart} – {shiftEnd}</Txt>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Txt size={12} bold>{DOW[dow(iso)]} ({iso.slice(8, 10)}-{iso.slice(5, 7)})</Txt>
                {d.note ? <Txt size={11} muted>{d.note}</Txt> : null}
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
              <TimeBox label="In" value={d.in ?? "--:--"} tone="in" />
              <TimeBox label="Out" value={d.out ?? "--:--"} tone="out" />
            </View>
            <View style={{ alignSelf: "flex-start", backgroundColor: st.bg, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 11, color: st.fg }}>{st.label}</Text>
            </View>
          </View>
        );
      }) : null}
    </Screen>
  );
}

function TimeBox({ label, value, tone }: { label: string; value: string; tone: "in" | "out" }) {
  const on = value !== "--:--";
  const bg = !on ? "#F3F4F0" : tone === "in" ? colors.okBg : "#EAF1FB";
  return (
    <View style={{ minWidth: 92, backgroundColor: bg, borderRadius: radius.sm, paddingVertical: 7, paddingHorizontal: 14, alignItems: "center" }}>
      <Txt size={9} muted>{label}</Txt>
      <Txt size={18} bold>{value}</Txt>
    </View>
  );
}
