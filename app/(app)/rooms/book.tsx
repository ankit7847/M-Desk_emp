import { useCallback, useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { api, ApiError } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { todayIST } from "@/lib/format";
import { ErrorBox, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const GREEN = "#27AE49";
const NAVY = "#1F3A66";
const CREAM = "#FBF4E6";
const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 10 }, (_, i) => 9 + i); // 09:00-19:00
const WD = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Book Room — calendar view: pick a room + date, then Make Booking to choose a slot.
export default function BookRoom() {
  const today = todayIST();
  const [roomId, setRoomId] = useState<string | null>(null);
  const [roomOpen, setRoomOpen] = useState(false);
  const [roomQuery, setRoomQuery] = useState("");
  const [selected, setSelected] = useState(today);
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [showForm, setShowForm] = useState(false);
  const [hour, setHour] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const rooms = useLoad(useCallback(() => api<any>("/api/meeting-rooms"), []));
  const day = useLoad(useCallback(() => api<any>(`/api/meeting-rooms/bookings?date=${selected}`), [selected]));
  const roomList = listOf(rooms.data, "rooms", "items");
  const roomName = roomList.find((r: any) => String(r.id) === roomId)?.name ?? "--Select Meeting Room--";
  const roomFiltered = roomList.filter((r: any) => !roomQuery.trim() || String(r.name ?? "").toLowerCase().includes(roomQuery.trim().toLowerCase()));
  const dayBookings = listOf(day.data, "bookings", "items").filter((b: any) => !roomId || String(b.roomId) === roomId);
  const taken = new Set(dayBookings.map((b: any) => Number(String(b.startTime).slice(0, 2))));

  const prev = () => setCursor((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }));
  const next = () => setCursor((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }));
  const startWd = (new Date(cursor.y, cursor.m, 1).getDay() + 6) % 7; // Mon = 0
  const dim = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const total = Math.ceil((startWd + dim) / 7) * 7;
  const gridStart = new Date(cursor.y, cursor.m, 1 - startWd);
  const cells = Array.from({ length: total }, (_, i) => { const d = new Date(gridStart); d.setDate(gridStart.getDate() + i); return d; });

  function makeBooking() {
    if (!roomId) { setErr("Please select a meeting room first."); return; }
    setErr(null); setShowForm(true);
  }
  async function confirm() {
    if (!roomId || hour == null) return;
    setBusy(true); setErr(null);
    try {
      await api("/api/meeting-rooms/bookings", { json: { roomId, date: selected, startTime: `${pad(hour)}:00`, endTime: `${pad(hour + 1)}:00`, reason } });
      setHour(null); setReason(""); setShowForm(false); day.reload();
    } catch (e) { setErr(e instanceof ApiError ? e.message : "Could not book."); }
    finally { setBusy(false); }
  }

  const selDate = new Date(`${selected}T00:00:00`);

  return (
    <Screen>
      <Stack.Screen options={{
        title: "Calendar",
        headerRight: () => (
          <Pressable onPress={makeBooking} style={{ backgroundColor: GREEN, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 7 }}>
            <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 14, color: "#fff" }}>Make Booking</Text>
          </Pressable>
        ),
      }} />

      {/* Room dropdown trigger */}
      <Pressable onPress={() => { setRoomQuery(""); setRoomOpen(true); }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 15 }}>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 16, color: colors.text }}>{roomName}</Text>
        <Ionicons name="chevron-down" size={20} color={colors.muted} />
      </Pressable>

      {/* Select Item modal picker */}
      <Modal visible={roomOpen} transparent animationType="fade" onRequestClose={() => setRoomOpen(false)}>
        <Pressable onPress={() => setRoomOpen(false)} style={{ flex: 1, backgroundColor: "rgba(40,33,8,0.45)", justifyContent: "center", paddingHorizontal: 22 }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: "#fff", borderRadius: 14, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 12 }}>
            <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 24, color: colors.text }}>Select Item</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: CREAM, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 13, marginTop: 16 }}>
              <Ionicons name="search" size={20} color={colors.muted} />
              <TextInput value={roomQuery} onChangeText={setRoomQuery} autoFocus placeholderTextColor={colors.muted} style={{ flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.text, padding: 0 }} />
            </View>
            <ScrollView style={{ maxHeight: 300, marginTop: 10 }} keyboardShouldPersistTaps="handled">
              {!roomQuery.trim() ? (
                <Pressable onPress={() => { setRoomId(null); setRoomOpen(false); }} style={{ paddingVertical: 14 }}>
                  <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 18, color: colors.text }}>--Select Meeting Room--</Text>
                </Pressable>
              ) : null}
              {roomFiltered.map((r: any) => (
                <Pressable key={r.id} onPress={() => { setRoomId(String(r.id)); setRoomOpen(false); }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14 }}>
                  <Text style={{ fontFamily: String(r.id) === roomId ? fonts.bold : fonts.serif, fontStyle: "italic", fontSize: 18, color: colors.text }}>{r.name}</Text>
                  {String(r.id) === roomId ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : null}
                </Pressable>
              ))}
              {roomQuery.trim() && roomFiltered.length === 0 ? (
                <View style={{ paddingVertical: 14 }}><Txt size={14} muted>No matches.</Txt></View>
              ) : null}
            </ScrollView>
            <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 6 }}>
              <Pressable onPress={() => setRoomOpen(false)} hitSlop={10} style={{ paddingVertical: 10, paddingHorizontal: 6 }}>
                <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 18, color: colors.accent }}>CLOSE</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Month header */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Pressable onPress={prev} hitSlop={10}><Ionicons name="chevron-back" size={22} color={NAVY} /></Pressable>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 19, color: NAVY, textDecorationLine: "underline" }}>{FULL[cursor.m].toUpperCase()} {cursor.y}</Text>
        <Pressable onPress={next} hitSlop={10}><Ionicons name="chevron-forward" size={22} color={NAVY} /></Pressable>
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
        {cells.map((d) => {
          const iso = isoOf(d);
          const inMonth = d.getMonth() === cursor.m;
          const isToday = iso === today;
          const isSel = iso === selected;
          return (
            <Pressable key={iso} onPress={() => { if (inMonth) { setSelected(iso); setShowForm(false); } }} disabled={!inMonth}
              style={{ width: `${100 / 7}%`, aspectRatio: 0.82, borderWidth: 0.5, borderColor: "#DADDE3", alignItems: "center", justifyContent: "center", backgroundColor: isToday ? GREEN : inMonth ? "#F1F2F5" : "transparent" }}>
              {inMonth ? (
                <View style={{ borderBottomWidth: isSel && !isToday ? 2 : 0, borderBottomColor: GREEN }}>
                  <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 16, color: isToday ? "#fff" : NAVY }}>{d.getDate()}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {/* Selected date */}
      <Text style={{ fontFamily: fonts.bold, fontSize: 20, color: NAVY, marginTop: 4 }}>{FULL[selDate.getMonth()]} {pad(selDate.getDate())}, {selDate.getFullYear()}</Text>

      <ErrorBox message={rooms.error ?? err} />

      {/* Make Booking form */}
      {showForm && roomId ? (
        <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 10 }}>
          <Txt bold size={14}>New booking · {roomName}</Txt>
          <Txt size={12} muted>Time slot</Txt>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {HOURS.map((h) => {
              const busyH = taken.has(h);
              const on = hour === h;
              return (
                <Pressable key={h} onPress={busyH ? undefined : () => setHour(h)} disabled={busyH}
                  style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: on ? colors.primary : busyH ? colors.danger : colors.border, backgroundColor: on ? colors.primary : busyH ? colors.dangerBg : "#fff" }}>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: on ? "#fff" : busyH ? colors.danger : colors.text }}>{pad(h)}:00</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={confirm} disabled={busy || hour == null} style={{ backgroundColor: hour == null || busy ? "#9FD3AC" : GREEN, borderRadius: radius.md, paddingVertical: 14, alignItems: "center", marginTop: 4 }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: "#fff" }}>{busy ? "Booking…" : "Confirm Booking"}</Text>
          </Pressable>
        </View>
      ) : dayBookings.length ? (
        <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
          {dayBookings.map((b: any, i: number) => (
            <View key={b.id ?? i} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
              <Ionicons name="time-outline" size={18} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Txt bold size={13}>{b.room?.name ?? b.roomName ?? roomName}</Txt>
                <Txt size={11} muted>{b.startTime}–{b.endTime}{b.reason ? ` · ${b.reason}` : ""}</Txt>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={{ paddingVertical: 24, alignItems: "center" }}>
          <Txt size={16} muted>No data found on this date</Txt>
        </View>
      )}
    </Screen>
  );
}
