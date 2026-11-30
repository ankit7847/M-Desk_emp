import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { api } from "@/api/client";
import type { AttendanceRecord, ClockState, Correction, Punch } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { fmtTime, todayIST } from "@/lib/format";
import { punchAction, punchAt, punchesOf } from "@/lib/clock";
import { ErrorBox, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

// C-08 shift (GS 09:30–18:30) until a roster API exists (GAP-03).
const SHIFT = { code: "GS", name: "GENERAL SHIFT", start: "09:30", end: "18:30" };
const DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const BLUE = "#3E6FD1";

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
// The reference app shows times/durations as HH.MM (dot), e.g. 10:51 -> "10.51", 0 -> "00.00".
const dotFromMin = (min: number | null) => (min == null ? "0.00" : `${Math.floor(min / 60)}.${String(min % 60).padStart(2, "0")}`);
const dotDur = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}.${String(min % 60).padStart(2, "0")}`;
const ddmmyyyy = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

const reasonAbbr = (s: string) => {
  const u = (s || "").toUpperCase();
  if (!u) return "";
  if (/ABSENT_PRESENT/.test(u)) return "A/P";
  if (/PRESENT_ABSENT/.test(u)) return "P/A";
  if (/HALF/.test(u)) return "HALF";
  if (/ABSENT/.test(u)) return "ABS";
  if (/LEAVE/.test(u)) return "LV";
  if (/HOLIDAY/.test(u)) return "HOL";
  if (/WEEK|WEEKOFF|OFF/.test(u)) return "WO";
  if (/PRESENT/.test(u)) return "P";
  return u.slice(0, 4);
};

type Day = { iso: string; in: string; out: string; late: number; under: number; ot: number; reason: string };

// C-09 submit attendance request (day status + reason), C-10 my requests and cancel.
export default function Submit() {
  const [weekStart, setWeekStart] = useState(() => mondayOf(todayIST()));

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekEnd = days[6];
  const thisWeek = mondayOf(todayIST());

  const load = useCallback(async () => {
    const months = [...new Set(days.map((d) => d.slice(0, 7)))];
    const [clockParts, corr] = await Promise.all([
      Promise.all(
        months.map(async (month) => {
          const [clock, att] = await Promise.all([
            api<ClockState>("/api/hr/me/clock", { query: { month } }),
            api<{ records?: AttendanceRecord[]; rows?: AttendanceRecord[] } | AttendanceRecord[]>("/api/hr/me/attendance", { query: { month } }).catch(() => [] as AttendanceRecord[]),
          ]);
          const records = Array.isArray(att) ? att : att.records ?? att.rows ?? [];
          return { punches: punchesOf(clock).filter((p) => punchAt(p)), records, shift: (clock as any).shift };
        }),
      ),
      api<{ mine?: Correction[] } | Correction[]>("/api/hr/attendance/corrections").then((r) => (Array.isArray(r) ? r : r.mine ?? [])).catch(() => [] as Correction[]),
    ]);
    return {
      punches: clockParts.flatMap((p) => p.punches) as Punch[],
      byDate: new Map(clockParts.flatMap((p) => p.records).map((r) => [r.date.slice(0, 10), String(r.status).toUpperCase()] as const)),
      shift: clockParts.find((p) => p.shift)?.shift,
      corrections: corr,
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
  const shiftLen = Math.max(0, endMin - startMin);

  const dayInfo = (iso: string): Day => {
    const dp = (data?.punches ?? []).filter((p) => punchAt(p).slice(0, 10) === iso);
    const ins = dp.filter((p) => punchAction(p) === "IN").sort((a, b) => punchAt(a).localeCompare(punchAt(b)));
    const outs = dp.filter((p) => punchAction(p) === "OUT").sort((a, b) => punchAt(a).localeCompare(punchAt(b)));
    const inMin = ins[0] ? minOfDay(punchAt(ins[0])) : null;
    const outMin = outs.length ? minOfDay(punchAt(outs[outs.length - 1])) : null;
    const late = inMin != null && inMin > startMin ? inMin - startMin : 0;
    const ot = outMin != null && outMin > endMin ? outMin - endMin : 0;
    const worked = inMin != null && outMin != null ? Math.max(0, outMin - inMin) : null;
    const under = worked != null && worked < shiftLen ? shiftLen - worked : 0;
    const corr = data?.corrections.find((c) => c.date.slice(0, 10) === iso);
    const reason = reasonAbbr(corr ? corr.requestedStatus ?? corr.status : data?.byDate.get(iso) ?? "");
    return { iso, in: dotFromMin(inMin), out: dotFromMin(outMin), late, under, ot, reason };
  };

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      {/* week navigator */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: 10, paddingHorizontal: 14 }}>
        <Pressable onPress={() => setWeekStart((w) => addDays(w, -7))} hitSlop={10}><Ionicons name="arrow-back" size={20} color={colors.text} /></Pressable>
        <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: BLUE }}>{weekStart} - {weekEnd}</Text>
        <Pressable onPress={() => setWeekStart((w) => addDays(w, 7))} hitSlop={10}>
          <Ionicons name="arrow-forward" size={20} color={weekStart >= thisWeek ? colors.muted : colors.text} />
        </Pressable>
      </View>

      <ErrorBox message={error} />

      {/* per-day request cards */}
      {data ? days.map((iso) => {
        const d = dayInfo(iso);
        const isToday = iso === todayIST();
        return (
          <Pressable key={iso} onPress={() => router.push({ pathname: "/(app)/attendance-request", params: { date: iso } })}>
            <View style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: isToday ? 2 : 1, borderColor: isToday ? BLUE : colors.border, padding: 14, gap: 12 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: BLUE }}>Shift {shiftCode}</Text>
                  <Txt size={13} bold>{SHIFT.name}</Txt>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: BLUE }}>{ddmmyyyy(iso)}</Text>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: BLUE }}>({DOW[dow(iso)]})</Text>
                </View>
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <TimeBox label="In" value={d.in} />
                  <TimeBox label="Out" value={d.out} />
                </View>
                <View style={{ gap: 2 }}>
                  <StatLine label="Late" value={dotDur(d.late)} />
                  <StatLine label="Under" value={dotDur(d.under)} />
                  <StatLine label="OT" value={dotDur(d.ot)} />
                </View>
              </View>

              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Txt size={13} muted>Reason Name</Txt>
                <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: d.reason && d.reason !== "P" ? colors.danger : colors.muted }}>{d.reason || "—"}</Text>
              </View>
            </View>
          </Pressable>
        );
      }) : null}
    </Screen>
  );
}

function TimeBox({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: "flex-start" }}>
      <Txt size={12} muted>{label}</Txt>
      <View style={{ minWidth: 76, backgroundColor: "#EAF1FB", borderRadius: radius.sm, paddingVertical: 8, paddingHorizontal: 14, alignItems: "center", marginTop: 3 }}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.text }}>{value}</Text>
      </View>
    </View>
  );
}

function StatLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "flex-end", alignItems: "baseline", gap: 8 }}>
      <Txt size={12} muted>{label}</Txt>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.text, minWidth: 44, textAlign: "right" }}>{value}</Text>
    </View>
  );
}
