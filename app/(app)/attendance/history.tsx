import { useCallback, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import type { AttendanceRecord, ClockState, Punch } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { addMonths, fmtTime, monthIST, todayIST } from "@/lib/format";
import { punchAction, punchAt } from "@/lib/clock";
import { Button, Empty, ErrorBox, Loading, Screen, Segmented, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// C-06 colours
const CELL: Record<string, { bg: string; fg: string; label: string }> = {
  PRESENT: { bg: "#1E9B5A", fg: "#fff", label: "Present" },
  LATE: { bg: "#E07B12", fg: "#fff", label: "Late" },
  HALF_DAY: { bg: "#E07B12", fg: "#fff", label: "Late" },
  ON_LEAVE: { bg: "#8E3FD6", fg: "#fff", label: "Leave" },
  LEAVE: { bg: "#8E3FD6", fg: "#fff", label: "Leave" },
  HOLIDAY: { bg: "#17A58F", fg: "#fff", label: "Holiday" },
  ABSENT: { bg: "#F26B6B", fg: "#fff", label: "Missed punch" },
};
const LEGEND: [string, string][] = [["#1E9B5A", "Present"], ["#E07B12", "Late"], ["#8E3FD6", "Leave"], ["#17A58F", "Holiday"], ["#F26B6B", "Missed punch"]];

const dmy = (iso: string) => `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(0, 4)}`;

function verdictPill(v?: string) {
  const t = String(v ?? "").toUpperCase();
  if (!t) return null;
  if (t.includes("VERIFIED")) return { text: "Verified", bg: colors.okBg, fg: colors.ok };
  if (t.includes("REVIEW")) return { text: "In review", bg: colors.warnBg, fg: colors.warn };
  return { text: t.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()), bg: colors.dangerBg, fg: colors.danger };
}

// C-05 punch history, C-06 attendance calendar, C-07 day sheet (month=YYYY-MM on every call).
export default function History() {
  const router = useRouter();
  const [month, setMonth] = useState(monthIST());
  const [view, setView] = useState<"list" | "calendar">("list");
  const [day, setDay] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [clock, att] = await Promise.all([
      api<ClockState>("/api/hr/me/clock", { query: { month } }),
      api<{ records?: AttendanceRecord[]; rows?: AttendanceRecord[] } | AttendanceRecord[]>("/api/hr/me/attendance", { query: { month } }),
    ]);
    const records = Array.isArray(att) ? att : att.records ?? att.rows ?? [];
    return { punches: [...((clock.punches ?? []) as Punch[])].sort((a, b) => punchAt(b).localeCompare(punchAt(a))), records };
  }, [month]);
  const { data, error, loading, reload } = useLoad(load);

  const byDate = new Map((data?.records ?? []).map((r) => [r.date.slice(0, 10), r.status] as const));
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); // 0 = Sunday
  const lead = (first + 6) % 7; // Monday first
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const today = todayIST();
  const dayIso = (d: number) => `${month}-${String(d).padStart(2, "0")}`;
  const dayPunches = day ? (data?.punches ?? []).filter((p) => punchAt(p).slice(0, 10) === day) : [];
  const dayStatus = day ? byDate.get(day) : undefined;

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Segmented value={view} onChange={setView} options={[["list", "History"], ["calendar", "Attendance Calendar"]] as const} />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Pressable onPress={() => setMonth(addMonths(month, -1))} hitSlop={10}><Txt bold size={18}>‹</Txt></Pressable>
        <Txt bold>{MONTHS[m - 1]} {y}</Txt>
        <Pressable onPress={() => month < monthIST() && setMonth(addMonths(month, 1))} hitSlop={10}><Txt bold size={18} color={month >= monthIST() ? colors.border : colors.text}>›</Txt></Pressable>
      </View>
      <ErrorBox message={error} />
      {loading && !data ? <Loading /> : null}

      {view === "list" ? (
        data?.punches.length ? (
          <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
            {data.punches.map((p, i) => {
              const at = punchAt(p);
              const pill = verdictPill(p.verdict ?? p.status);
              const act = punchAction(p);
              return (
                <View key={p.id ?? i} style={{ flexDirection: "row", padding: 12, gap: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                  <View style={{ width: 86 }}>
                    <Txt size={12} bold>{dmy(at.slice(0, 10))}</Txt>
                    <Txt size={10} muted>{fmtTime(at)}</Txt>
                    <View style={{ alignSelf: "flex-start", marginTop: 4, backgroundColor: act === "IN" ? colors.okBg : "#EEF0EA", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 }}>
                      <Text style={{ fontFamily: fonts.semibold, fontSize: 10, color: act === "IN" ? colors.ok : colors.muted }}>{act === "IN" ? "In" : act === "OUT" ? "Out" : act}</Text>
                    </View>
                  </View>
                  <View style={{ flex: 1 }}><Txt size={12}>{p.place ?? ""}</Txt></View>
                  {pill ? <View style={{ alignSelf: "flex-start", backgroundColor: pill.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 10, color: pill.fg }}>{pill.text}</Text></View> : null}
                </View>
              );
            })}
          </View>
        ) : data ? <Empty text="No punches this month" /> : null
      ) : (
        <>
          <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 10 }}>
            <View style={{ flexDirection: "row", marginBottom: 6 }}>
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <View key={i} style={{ flex: 1, alignItems: "center" }}><Txt size={10} muted>{d}</Txt></View>)}
            </View>
            {Array.from({ length: cells.length / 7 }).map((_, r) => (
              <View key={r} style={{ flexDirection: "row", marginBottom: 6 }}>
                {cells.slice(r * 7, r * 7 + 7).map((d, c) => {
                  if (!d) return <View key={c} style={{ flex: 1 }} />;
                  const iso = dayIso(d);
                  const st = CELL[byDate.get(iso) ?? ""];
                  const isToday = iso === today;
                  return (
                    <Pressable key={c} onPress={() => setDay(iso)} style={{ flex: 1, alignItems: "center" }}>
                      <View style={{ width: 34, height: 34, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: st?.bg ?? "#F1F2ED", borderWidth: isToday ? 2 : 0, borderColor: colors.primary }}>
                        <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: st?.fg ?? colors.muted }}>{d}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
          <View style={{ gap: 6, paddingHorizontal: 4 }}>
            {LEGEND.map(([c, l]) => (
              <View key={l} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: c }} />
                <Txt size={11}>{l}</Txt>
              </View>
            ))}
          </View>
        </>
      )}

      {/* C-07 day sheet */}
      <Modal visible={!!day} transparent animationType="slide" onRequestClose={() => setDay(null)}>
        <Pressable onPress={() => setDay(null)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" }}>
          <Pressable style={{ backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 18, gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Txt bold size={16}>{day ? `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1].slice(0, 3)} ${day.slice(0, 4)}` : ""}</Txt>
              {dayStatus && CELL[dayStatus] ? <View style={{ backgroundColor: CELL[dayStatus].bg + "22", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 10, color: CELL[dayStatus].bg }}>{CELL[dayStatus].label}</Text></View> : null}
            </View>
            <Txt size={11} muted>
              Clock in {dayPunches.filter((p) => punchAction(p) === "IN").map((p) => fmtTime(punchAt(p)))[0] ?? "—"} · Clock out {dayPunches.filter((p) => punchAction(p) === "OUT").map((p) => fmtTime(punchAt(p)))[0] ?? "—"}
            </Txt>
            {dayStatus === "ABSENT" ? (
              <View style={{ backgroundColor: colors.warnBg, padding: 10, borderRadius: radius.md }}>
                <Txt size={11} color={colors.warn}>No punch recorded. Ask for a correction, or apply leave for the day.</Txt>
              </View>
            ) : null}
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}><Button title="Apply leave" variant="outline" onPress={() => { setDay(null); router.push("/(app)/leave/apply" as any); }} /></View>
              <View style={{ flex: 1 }}><Button title="Regularise" onPress={() => { setDay(null); router.push("/(app)/attendance/submit" as any); }} /></View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
