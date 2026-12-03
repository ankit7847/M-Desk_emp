import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { todayIST } from "@/lib/format";
import { Card, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const GREEN = "#27AE49";
const NAVY = "#1F3A66";
const pad = (n: number) => String(n).padStart(2, "0");
const WD = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Shift a date by whole months, keeping the day (clamped to the new month's length).
const shiftMonth = (iso: string, delta: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  const first = new Date(y, m - 1 + delta, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return isoOf(new Date(first.getFullYear(), first.getMonth(), Math.min(d, last)));
};

// Training calendar — month grid; tapping a date lists that day's sessions.
export default function TrainingCalendar() {
  const today = todayIST();
  const [selected, setSelected] = useState(today);

  const load = useCallback(() => api<any>(`/api/hr/training/sessions?date=${selected}`), [selected]);
  const { data, loading, reload } = useLoad(load);
  const sessions = listOf(data, "sessions", "items", "rows");

  const sy = Number(selected.slice(0, 4));
  const sm = Number(selected.slice(5, 7)) - 1;
  const sd = Number(selected.slice(8, 10));

  const startWd = (new Date(sy, sm, 1).getDay() + 6) % 7; // Mon = 0
  const dim = new Date(sy, sm + 1, 0).getDate();
  const total = Math.ceil((startWd + dim) / 7) * 7;
  const gridStart = new Date(sy, sm, 1 - startWd);
  const cells = Array.from({ length: total }, (_, i) => { const d = new Date(gridStart); d.setDate(gridStart.getDate() + i); return d; });

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      {/* Month header */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Pressable onPress={() => setSelected((s) => shiftMonth(s, -1))} hitSlop={10}><Ionicons name="chevron-back" size={22} color={NAVY} /></Pressable>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 19, color: NAVY, textDecorationLine: "underline" }}>{FULL[sm].toUpperCase()} {sy}</Text>
        <Pressable onPress={() => setSelected((s) => shiftMonth(s, 1))} hitSlop={10}><Ionicons name="chevron-forward" size={22} color={NAVY} /></Pressable>
      </View>

      {/* Weekday headers */}
      <View style={{ flexDirection: "row" }}>
        {WD.map((d) => (
          <View key={d} style={{ width: `${100 / 7}%`, alignItems: "center" }}>
            <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 12, color: NAVY }}>{d}</Text>
          </View>
        ))}
      </View>

      {/* Day grid */}
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {cells.map((d, i) => {
          const iso = isoOf(d);
          const inMonth = d.getMonth() === sm;
          const isToday = iso === today;
          const isSel = iso === selected;
          return (
            <Pressable key={`${iso}-${i}`} onPress={() => { if (inMonth) setSelected(iso); }} disabled={!inMonth}
              style={{ width: `${100 / 7}%`, aspectRatio: 1, borderWidth: inMonth ? 0.5 : 0, borderColor: "#DADDE3", alignItems: "center", justifyContent: "center", backgroundColor: isToday && inMonth ? GREEN : inMonth ? "#F1F2F5" : "transparent" }}>
              {inMonth ? (
                <View style={{ borderBottomWidth: isSel && !isToday ? 2 : 0, borderBottomColor: GREEN }}>
                  <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 16, color: isToday ? "#fff" : NAVY, textAlign: "center", includeFontPadding: false }}>{d.getDate()}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {/* Selected date */}
      <Text style={{ fontFamily: fonts.bold, fontSize: 20, color: NAVY, marginTop: -46 }}>{FULL[sm]} {sd}, {sy}</Text>

      {loading && !data ? <Loading /> : null}
      {!loading && sessions.length === 0 ? (
        <View style={{ paddingVertical: 40, alignItems: "center" }}>
          <Txt size={17} muted>No data found on this date</Txt>
        </View>
      ) : null}
      {sessions.map((s: any, i: number) => (
        <Card key={s.id ?? i}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 2 }}>
            <View style={{ width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.primaryLight, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="school-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt bold size={13}>{s.title ?? s.name ?? "Training"}</Txt>
              <Txt size={11} muted>{[s.startTime, s.endTime ? `– ${s.endTime}` : null, s.trainer ? `· ${s.trainer}` : null].filter(Boolean).join(" ")}</Txt>
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
