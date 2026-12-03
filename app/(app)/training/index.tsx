import { useCallback, useState } from "react";
import { Linking, View } from "react-native";
import { api, ApiError } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { Button, Card, Chip, ErrorBox, Loading, Screen, Txt } from "@/ui";

// Training (GET /api/hr/training/me). TODO(api): confirm keys (enrollments[].course, status, videoUrl).
export default function Training() {
  const load = useCallback(() => api<any>("/api/hr/training/me"), []);
  const { data, error, loading, reload } = useLoad(load);
  const items = listOf(data, "enrollments", "courses", "rows");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function setStatus(e: any, status: string) {
    setBusy(String(e.id)); setErr(null);
    try { await api(`/api/hr/training/enrollments/${e.id}`, { method: "PATCH", json: { status } }); reload(); }
    catch (x) { setErr(x instanceof ApiError ? x.message : "Could not update."); }
    finally { setBusy(null); }
  }
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error ?? err} />
      {loading && !data ? <Loading /> : null}
      {data && items.length === 0 ? (
        <View style={{ paddingVertical: 150, alignItems: "center" }}>
          <Txt size={18} muted>No training found.</Txt>
        </View>
      ) : null}
      {items.map((e: any) => {
        const c = e.course ?? e;
        const done = e.status === "COMPLETED";
        return (
          <Card key={e.id}>
            <Txt bold size={13}>{c.title ?? c.name}</Txt>
            {c.description ? <Txt size={11} muted>{c.description}</Txt> : null}
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <Chip label={String(e.status ?? "ASSIGNED").replace("_", " ").toLowerCase()} tone={done ? "ok" : "warn"} />
              {e.score != null ? <Txt size={11} muted>score {e.score}</Txt> : null}
            </View>
            {!done ? (
              <View style={{ flexDirection: "row", gap: 8 }}>
                {e.status !== "IN_PROGRESS" ? <View style={{ flex: 1 }}><Button title="Start" onPress={() => setStatus(e, "IN_PROGRESS")} loading={busy === String(e.id)} /></View> : null}
                {c.videoUrl ? <View style={{ flex: 1 }}><Button title="Open video" variant="outline" icon="play-outline" onPress={() => Linking.openURL(c.videoUrl)} /></View> : null}
              </View>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}
