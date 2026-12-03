import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api, ApiError } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { Card, ErrorBox, Loading, Screen, Txt } from "@/ui";
import { colors, fonts } from "@/ui/theme";

// Available training sessions an employee can enroll in.
export default function TrainingAvailability() {
  const load = useCallback(() => api<any>("/api/hr/training/available"), []);
  const { data, loading, reload } = useLoad(load);
  const sessions = listOf(data, "sessions", "available", "courses", "items");

  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function enroll(s: any) {
    setBusy(String(s.id)); setErr(null);
    try { await api("/api/hr/training/enroll", { json: { courseId: s.id } }); reload(); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not enroll."); }
    finally { setBusy(null); }
  }

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={err} />
      {loading && !data ? <Loading /> : null}
      {!loading && sessions.length === 0 ? (
        <View style={{ paddingVertical: 150, alignItems: "center" }}>
          <Txt size={18} muted>No training found.</Txt>
        </View>
      ) : null}
      {sessions.map((s: any, i: number) => (
        <Card key={s.id ?? i}>
          <Txt bold size={13}>{s.title ?? s.name ?? "Training"}</Txt>
          {s.description ? <Txt size={11} muted>{s.description}</Txt> : null}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="calendar-outline" size={14} color={colors.muted} />
            <Txt size={11} muted>{[s.date ? fmtDate(s.date) : null, s.startTime, s.trainer ? `· ${s.trainer}` : null].filter(Boolean).join(" ")}</Txt>
          </View>
          <Pressable onPress={busy ? undefined : () => enroll(s)} disabled={busy === String(s.id)} style={{ alignSelf: "flex-start" }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: busy === String(s.id) ? colors.muted : colors.accent }}>
              {busy === String(s.id) ? "Enrolling…" : "Request to enroll"}
            </Text>
          </Pressable>
        </Card>
      ))}
    </Screen>
  );
}
