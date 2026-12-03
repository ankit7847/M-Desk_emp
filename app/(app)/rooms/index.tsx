import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api, ApiError } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { todayIST } from "@/lib/format";
import { ErrorBox, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

// My Booking — current/upcoming vs history, filtered by year.
export default function MyBooking() {
  const [tab, setTab] = useState<"upcoming" | "history">("upcoming");
  const [year, setYear] = useState(Number(todayIST().slice(0, 4)));
  const [yearOpen, setYearOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const mine = useLoad(useCallback(() => api<any>("/api/meeting-rooms/bookings?mine=true"), []));
  const all = listOf(mine.data, "bookings", "items");
  const today = todayIST();

  const yearsFromData = all.map((b: any) => Number(String(b.date ?? "").slice(0, 4))).filter(Boolean);
  const years = Array.from(new Set([year, Number(today.slice(0, 4)), Number(today.slice(0, 4)) - 1, ...yearsFromData])).sort((a, b) => b - a);

  const rows = all.filter((b: any) => {
    const d = String(b.date ?? "").slice(0, 10);
    if (Number(d.slice(0, 4)) !== year) return false;
    return tab === "upcoming" ? d >= today : d < today;
  });

  async function cancel(id: string) {
    setBusy(id); setErr(null);
    try { await api(`/api/meeting-rooms/bookings/${id}`, { method: "DELETE" }); mine.reload(); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not cancel."); }
    finally { setBusy(null); }
  }

  return (
    <Screen onRefresh={mine.reload} refreshing={mine.loading}>
      {/* Current and Upcoming / History toggle */}
      <View style={{ flexDirection: "row", backgroundColor: "#FBF2DD", borderRadius: radius.md, padding: 4 }}>
        {(["upcoming", "history"] as const).map((v) => {
          const on = tab === v;
          return (
            <Pressable key={v} onPress={() => setTab(v)} style={{ flex: 1, backgroundColor: on ? colors.accent : "transparent", borderRadius: radius.sm, paddingVertical: 12, alignItems: "center" }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: on ? "#fff" : colors.text }}>{v === "upcoming" ? "Current and Upcoming" : "History"}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Year dropdown */}
      <View>
        <Pressable onPress={() => setYearOpen((o) => !o)} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#FBF4E6", borderRadius: radius.md, paddingVertical: 15, paddingHorizontal: 16 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.text }}>{year}</Text>
          <Ionicons name={yearOpen ? "chevron-up" : "chevron-down"} size={20} color={colors.muted} />
        </Pressable>
        {yearOpen ? (
          <View style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginTop: 6, overflow: "hidden" }}>
            {years.map((y) => (
              <Pressable key={y} onPress={() => { setYear(y); setYearOpen(false); }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12, paddingHorizontal: 16 }}>
                <Text style={{ fontFamily: y === year ? fonts.bold : fonts.regular, fontSize: 14, color: colors.text }}>{y}</Text>
                {y === year ? <Ionicons name="checkmark" size={16} color={colors.primary} /> : null}
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <ErrorBox message={mine.error ?? err} />
      {mine.loading && !mine.data ? <Loading /> : null}

      {mine.data && rows.length === 0 ? (
        <View style={{ paddingVertical: 24, alignItems: "center" }}>
          <Txt size={18} muted>No Bookings found.</Txt>
        </View>
      ) : null}

      {rows.map((b: any) => (
        <View key={b.id} style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Ionicons name="business-outline" size={18} color={colors.primary} />
            <Txt bold size={14}>{b.room?.name ?? b.roomName ?? "Room"}</Txt>
          </View>
          <Txt size={12} muted>{b.date} · {b.startTime}–{b.endTime}{b.reason ? ` · ${b.reason}` : ""}</Txt>
          {tab === "upcoming" ? (
            <Pressable onPress={() => cancel(String(b.id))} disabled={busy === String(b.id)} style={{ alignSelf: "flex-start", borderWidth: 1, borderColor: colors.danger, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 6, marginTop: 4 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.danger }}>{busy === String(b.id) ? "Cancelling…" : "Cancel"}</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
    </Screen>
  );
}
