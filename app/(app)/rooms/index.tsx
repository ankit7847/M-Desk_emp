import { useCallback, useState } from "react";
import { View } from "react-native";
import { api, ApiError } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { todayIST } from "@/lib/format";
import { Button, Card, Chip, Empty, ErrorBox, Field, Screen, Segmented, Txt } from "@/ui";

const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 10 }, (_, i) => 9 + i); // 09:00-19:00 slots

// Meeting rooms. TODO(api): confirm booking keys (roomId, startTime, endTime as HH:mm).
export default function Rooms() {
  const [tab, setTab] = useState<"book" | "mine">("book");
  const [date, setDate] = useState(todayIST());
  const [roomId, setRoomId] = useState<string | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const rooms = useLoad(useCallback(() => api<any>("/api/meeting-rooms"), []));
  const day = useLoad(useCallback(() => api<any>(`/api/meeting-rooms/bookings?date=${date}`), [date]));
  const mine = useLoad(useCallback(() => api<any>("/api/meeting-rooms/bookings?mine=true"), []));
  const roomList = listOf(rooms.data, "rooms", "items");
  const taken = new Set(listOf(day.data, "bookings", "items").filter((b: any) => String(b.roomId) === roomId).map((b: any) => Number(String(b.startTime).slice(0, 2))));

  async function book() {
    if (!roomId || hour == null) return;
    setBusy("book"); setErr(null);
    try {
      await api("/api/meeting-rooms/bookings", { json: { roomId, date, startTime: `${pad(hour)}:00`, endTime: `${pad(hour + 1)}:00`, reason } });
      setHour(null); setReason(""); day.reload(); mine.reload(); setTab("mine");
    } catch (e) { setErr(e instanceof ApiError ? e.message : "Could not book."); }
    finally { setBusy(null); }
  }
  async function cancel(id: string) {
    setBusy(id); setErr(null);
    try { await api(`/api/meeting-rooms/bookings/${id}`, { method: "DELETE" }); mine.reload(); day.reload(); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not cancel."); }
    finally { setBusy(null); }
  }

  return (
    <Screen onRefresh={() => { rooms.reload(); day.reload(); mine.reload(); }}>
      <Segmented value={tab} onChange={setTab} options={[["book", "Book a room"], ["mine", "My bookings"]] as const} />
      <ErrorBox message={rooms.error ?? err} />
      {tab === "book" ? (
        <>
          <Field label="Date (YYYY-MM-DD)" icon="calendar-outline" value={date} onChangeText={setDate} />
          <Txt size={12} bold>Room</Txt>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {roomList.map((r: any) => <Chip key={r.id} label={r.name} active={roomId === String(r.id)} onPress={() => { setRoomId(String(r.id)); setHour(null); }} />)}
          </View>
          {roomList.length === 0 && rooms.data ? <Empty text="No rooms available" /> : null}
          {roomId ? (
            <>
              <Txt size={12} bold>Time slot</Txt>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                {HOURS.map((h) => <Chip key={h} label={`${pad(h)}:00`} tone={taken.has(h) ? "danger" : "muted"} active={hour === h} onPress={taken.has(h) ? undefined : () => setHour(h)} />)}
              </View>
              <Field label="Reason" value={reason} onChangeText={setReason} />
              <Button title="Book" icon="checkmark" onPress={book} loading={busy === "book"} disabled={hour == null} />
            </>
          ) : null}
        </>
      ) : (
        <>
          {listOf(mine.data, "bookings", "items").length === 0 ? <Empty text="No bookings" /> : null}
          {listOf(mine.data, "bookings", "items").map((b: any) => (
            <Card key={b.id}>
              <Txt bold size={13}>{b.room?.name ?? b.roomName ?? "Room"}</Txt>
              <Txt size={11} muted>{b.date} · {b.startTime}–{b.endTime}{b.reason ? ` · ${b.reason}` : ""}</Txt>
              <Button title="Cancel" variant="danger" onPress={() => cancel(String(b.id))} loading={busy === String(b.id)} />
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
