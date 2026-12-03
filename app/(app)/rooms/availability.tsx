import { useCallback, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { todayIST } from "@/lib/format";
import { ErrorBox, Loading, Screen, Txt } from "@/ui";
import { ClockPicker } from "@/ui/pickers";
import { colors, fonts, radius } from "@/ui/theme";

const GREEN = "#27AE49";
const NAVY = "#1F3A66";
const CREAM = "#FBF4E6";
const pad = (n: number) => String(n).padStart(2, "0");
const WD = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const dmy = (iso: string) => { const [y, m, d] = iso.split("-"); return `${d}-${m}-${y}`; };
const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Availability Search — pick a date + time window, Search to see which rooms are free.
export default function Availability() {
  const today = todayIST();
  const [dateIso, setDateIso] = useState(today);
  const [from, setFrom] = useState("09:00");
  const [to, setTo] = useState("10:00");
  const [dateOpen, setDateOpen] = useState(false);
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [timePicker, setTimePicker] = useState<"from" | "to" | null>(null);
  const [searched, setSearched] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const rooms = useLoad(useCallback(() => api<any>("/api/meeting-rooms"), []));
  const day = useLoad(useCallback(() => api<any>(`/api/meeting-rooms/bookings?date=${dateIso}`), [dateIso]));
  const roomList = listOf(rooms.data, "rooms", "items");
  const bookings = listOf(day.data, "bookings", "items");

  const prev = () => setCursor((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }));
  const next = () => setCursor((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }));
  const startWd = (new Date(cursor.y, cursor.m, 1).getDay() + 6) % 7;
  const dim = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const total = Math.ceil((startWd + dim) / 7) * 7;
  const gridStart = new Date(cursor.y, cursor.m, 1 - startWd);
  const cells = Array.from({ length: total }, (_, i) => { const d = new Date(gridStart); d.setDate(gridStart.getDate() + i); return d; });

  // overlap of a booking with the chosen [from, to) window (HH:MM strings compare lexically)
  const conflictsFor = (roomId: string) =>
    bookings.filter((b: any) => String(b.roomId) === String(roomId))
      .filter((b: any) => { const s = String(b.startTime).slice(0, 5); const e = String(b.endTime).slice(0, 5); return s < to && e > from; });

  function search() {
    if (to <= from) { setErr("End time must be after start time."); return; }
    setErr(null); setSearched(true); day.reload();
  }

  return (
    <Screen>
      <ErrorBox message={rooms.error ?? err} />

      {/* Date */}
      <View style={{ gap: 8 }}>
        <Txt size={15} muted>Date</Txt>
        <Pressable onPress={() => { setCursor({ y: Number(dateIso.slice(0, 4)), m: Number(dateIso.slice(5, 7)) - 1 }); setDateOpen(true); }}
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 16 }}>
          <Text style={{ fontFamily: fonts.regular, fontSize: 20, color: colors.text }}>{dmy(dateIso)}</Text>
          <Ionicons name="calendar-outline" size={24} color={colors.muted} />
        </Pressable>
      </View>

      {/* From / To */}
      <View style={{ flexDirection: "row", gap: 14, marginTop: 4 }}>
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={{ fontFamily: fonts.regular, fontSize: 15, color: colors.muted }}>From <Text style={{ color: colors.danger }}>*</Text></Text>
          <Pressable onPress={() => setTimePicker("from")} style={{ backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 16 }}>
            <Text style={{ fontFamily: fonts.regular, fontSize: 20, color: colors.text }}>{from}</Text>
          </Pressable>
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={{ fontFamily: fonts.regular, fontSize: 15, color: colors.muted }}>To <Text style={{ color: colors.danger }}>*</Text></Text>
          <Pressable onPress={() => setTimePicker("to")} style={{ backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 16 }}>
            <Text style={{ fontFamily: fonts.regular, fontSize: 20, color: colors.text }}>{to}</Text>
          </Pressable>
        </View>
      </View>

      {/* Search */}
      <Pressable onPress={search} style={{ backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 16, alignItems: "center", marginTop: 6 }}>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 17, color: "#fff" }}>Search</Text>
      </Pressable>

      {/* Results */}
      {searched ? (
        <View style={{ gap: 12, marginTop: 6 }}>
          {(rooms.loading || day.loading) && !rooms.data ? <Loading /> : null}
          {rooms.data && roomList.length === 0 ? (
            <View style={{ paddingVertical: 24, alignItems: "center" }}><Txt size={16} muted>No rooms available</Txt></View>
          ) : null}
          {roomList.map((r: any) => {
            const conflicts = conflictsFor(r.id);
            const free = conflicts.length === 0;
            return (
              <View key={r.id} style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 8 }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <Txt bold size={15}>{r.name}</Txt>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: free ? "#E6F6EB" : colors.dangerBg, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 }}>
                    <Ionicons name={free ? "checkmark-circle" : "close-circle"} size={16} color={free ? GREEN : colors.danger} />
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: free ? GREEN : colors.danger }}>{free ? "Available" : "Booked"}</Text>
                  </View>
                </View>
                <Txt size={12} muted>{dmy(dateIso)} · {from}–{to}</Txt>
                {conflicts.map((b: any, i: number) => (
                  <Txt key={b.id ?? i} size={12} color={colors.danger}>Booked {String(b.startTime).slice(0, 5)}–{String(b.endTime).slice(0, 5)}{b.reason ? ` · ${b.reason}` : ""}</Txt>
                ))}
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Date calendar modal */}
      <Modal visible={dateOpen} transparent animationType="fade" onRequestClose={() => setDateOpen(false)}>
        <Pressable onPress={() => setDateOpen(false)} style={{ flex: 1, backgroundColor: "rgba(40,33,8,0.45)", justifyContent: "center", paddingHorizontal: 22 }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: "#fff", borderRadius: 14, padding: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <Pressable onPress={prev} hitSlop={10}><Ionicons name="chevron-back" size={22} color={NAVY} /></Pressable>
              <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 18, color: NAVY, textDecorationLine: "underline" }}>{FULL[cursor.m].toUpperCase()} {cursor.y}</Text>
              <Pressable onPress={next} hitSlop={10}><Ionicons name="chevron-forward" size={22} color={NAVY} /></Pressable>
            </View>
            <View style={{ flexDirection: "row" }}>
              {WD.map((d) => (<View key={d} style={{ width: `${100 / 7}%`, alignItems: "center" }}><Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 11, color: NAVY }}>{d}</Text></View>))}
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {cells.map((d) => {
                const iso = isoOf(d);
                const inMonth = d.getMonth() === cursor.m;
                const isToday = iso === today;
                const isSel = iso === dateIso;
                return (
                  <Pressable key={iso} onPress={() => { if (inMonth) { setDateIso(iso); setDateOpen(false); setSearched(false); } }} disabled={!inMonth}
                    style={{ width: `${100 / 7}%`, aspectRatio: 0.9, borderWidth: 0.5, borderColor: "#DADDE3", alignItems: "center", justifyContent: "center", backgroundColor: isToday ? GREEN : inMonth ? "#F1F2F5" : "transparent" }}>
                    {inMonth ? (
                      <View style={{ borderBottomWidth: isSel && !isToday ? 2 : 0, borderBottomColor: GREEN }}>
                        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 15, color: isToday ? "#fff" : NAVY }}>{d.getDate()}</Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 8 }}>
              <Pressable onPress={() => setDateOpen(false)} hitSlop={10} style={{ paddingVertical: 8, paddingHorizontal: 6 }}>
                <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 18, color: colors.accent }}>CLOSE</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Time picker — themed clock dialog */}
      <ClockPicker
        key={timePicker ?? "none"}
        visible={timePicker != null}
        initial={timePicker === "to" ? to : from}
        onCancel={() => setTimePicker(null)}
        onConfirm={(hhmm) => {
          const target = timePicker;
          setTimePicker(null);
          if (target === "from") setFrom(hhmm); else if (target === "to") setTo(hhmm);
          setSearched(false);
        }}
      />
    </Screen>
  );
}
