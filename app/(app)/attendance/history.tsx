import { useCallback, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/api/client";
import type { AttendanceRecord, ClockState, Punch } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { addMonths, fmtTime, fmtTimeSec, monthIST, todayIST } from "@/lib/format";
import { punchAction, punchAt, punchesOf } from "@/lib/clock";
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
  const insets = useSafeAreaInsets();
  const [month, setMonth] = useState(monthIST());
  const [view, setView] = useState<"list" | "calendar">("list");
  const [day, setDay] = useState<string | null>(null);
  const [sortDesc, setSortDesc] = useState(true); // true = newest first

  const load = useCallback(async () => {
    const [clock, att] = await Promise.all([
      api<ClockState>("/api/hr/me/clock", { query: { month } }),
      api<{ records?: AttendanceRecord[]; rows?: AttendanceRecord[] } | AttendanceRecord[]>("/api/hr/me/attendance", { query: { month } }),
    ]);
    if (__DEV__) console.log("[history] GET /api/hr/me/clock ->", JSON.stringify(clock));
    const records = Array.isArray(att) ? att : att.records ?? att.rows ?? [];
    let punches = punchesOf(clock).filter((p) => punchAt(p));
    // Some backends don't filter this endpoint by month; fall back to the unfiltered call, then filter here.
    if (!punches.length) {
      const all = await api<ClockState>("/api/hr/me/clock").catch(() => ({} as ClockState));
      if (__DEV__) console.log("[history] fallback GET /api/hr/me/clock (no month) ->", JSON.stringify(all));
      punches = punchesOf(all).filter((p) => punchAt(p) && punchAt(p).slice(0, 7) === month);
    }
    return { punches: punches.sort((a, b) => punchAt(b).localeCompare(punchAt(a))), records };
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

  // Latest day that has any punch; an open In on this day isn't "missed" yet, earlier ones are.
  const allPunches = data?.punches ?? [];
  const maxDay = allPunches.length ? punchAt(allPunches[0]).slice(0, 10) : "";
  // An In with no later Out on the same day, on a day that's definitely over (activity exists afterwards).
  const noClockOut = (p: Punch) => {
    if (punchAction(p) !== "IN") return false;
    const d = punchAt(p).slice(0, 10);
    const t = punchAt(p);
    if (d >= maxDay) return false;
    return !allPunches.some((q) => punchAction(q) === "OUT" && punchAt(q).slice(0, 10) === d && punchAt(q) > t);
  };
  const listPunches = sortDesc ? allPunches : [...allPunches].reverse();

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Segmented value={view} onChange={setView} options={[["list", "History"], ["calendar", "Attendance Calendar"]] as const} />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Pressable onPress={() => setMonth(addMonths(month, -1))} hitSlop={10}><Txt bold size={18}>‹</Txt></Pressable>
        <Txt bold>{MONTHS[m - 1]} {y}</Txt>
        <Pressable onPress={() => setMonth(addMonths(month, 1))} hitSlop={10}><Txt bold size={18} color={colors.text}>›</Txt></Pressable>
      </View>
      {view === "list" && (data?.punches.length ?? 0) > 1 ? (
        <Pressable onPress={() => setSortDesc((s) => !s)} hitSlop={8} style={{ alignSelf: "flex-end", flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 2 }}>
          <Ionicons name="swap-vertical" size={15} color={colors.primary} />
          <Txt size={12} bold color={colors.primary}>{sortDesc ? "Newest first" : "Oldest first"}</Txt>
        </Pressable>
      ) : null}
      <ErrorBox message={error} />
      {loading && !data ? <Loading /> : null}

      {view === "list" ? (
        listPunches.length ? (
          <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: "hidden" }}>
            {/* column headers */}
            <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#F7F8F4", borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <Txt size={12} bold style={{ width: 92 }}>Date &amp; Time</Txt>
              <Txt size={12} bold style={{ flex: 1 }}>Address</Txt>
              <Txt size={12} bold style={{ width: 56, textAlign: "right" }}>Remarks</Txt>
            </View>
            {listPunches.map((p, i) => {
              const at = punchAt(p);
              const pill = noClockOut(p) ? { text: "No clock-out", bg: colors.dangerBg, fg: colors.danger } : verdictPill(p.verdict ?? p.status);
              const act = punchAction(p);
              const address = p.address ?? p.place ?? "";
              const remarks = p.remarks ?? p.remark ?? p.note ?? "";
              return (
                <View key={p.id ?? i} style={{ flexDirection: "row", gap: 10, paddingHorizontal: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                  {/* Date & Time */}
                  <View style={{ width: 92 }}>
                    <Txt size={12} bold>{dmy(at.slice(0, 10))}</Txt>
                    <Txt size={11} muted>{fmtTimeSec(at)}</Txt>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 5 }}>
                      <View style={{ backgroundColor: act === "IN" ? colors.okBg : "#EEF0EA", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 }}>
                        <Text style={{ fontFamily: fonts.semibold, fontSize: 9, color: act === "IN" ? colors.ok : colors.muted }}>{act === "IN" ? "In" : act === "OUT" ? "Out" : act}</Text>
                      </View>
                      {pill ? <View style={{ backgroundColor: pill.bg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 9, color: pill.fg }}>{pill.text}</Text></View> : null}
                    </View>
                  </View>
                  {/* Address */}
                  <View style={{ flex: 1 }}><Txt size={12} color="#3E6FD1">{address || "—"}</Txt></View>
                  {/* Remarks */}
                  <View style={{ width: 56 }}><Txt size={12} muted style={{ textAlign: "right" }}>{remarks || "-"}</Txt></View>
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
          <Pressable style={{ backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 18, paddingBottom: Math.max(insets.bottom, 16) + 28, gap: 10 }}>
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
