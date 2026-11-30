import { useCallback, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { api, ApiError, filePart } from "@/api/client";
import { takePhoto } from "@/lib/files";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { Button, Card, Chip, Empty, ErrorBox, Field, Loading, Screen, Segmented, Txt } from "@/ui";
import { colors } from "@/ui/theme";

const PROOFS = ["PHOTO", "GPS", "DOCUMENT", "NONE"] as const;

// Tasks (GET /api/hr/day buckets). TODO(api): confirm bucket keys.
export default function Tasks() {
  const [tab, setTab] = useState<"today" | "add" | "done">("today");
  const load = useCallback(() => api<any>("/api/hr/day"), []);
  const { data, error, loading, reload } = useLoad(load);
  const pending = listOf(data, "pending");
  const submitted = listOf(data, "submitted");
  const verified = listOf(data, "verified");
  const returned = listOf(data, "returned");
  const [title, setTitle] = useState(""); const [kra, setKra] = useState(""); const [due, setDue] = useState("");
  const [proofType, setProofType] = useState<string>("PHOTO");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function add() {
    setBusy("add"); setErr(null);
    try {
      await api("/api/hr/day", { json: { title, kraTag: kra || undefined, dueAt: due || undefined, proofType } });
      setTitle(""); setKra(""); setDue(""); setTab("today"); reload();
    } catch (e) { setErr(e instanceof ApiError ? e.message : "Could not add."); }
    finally { setBusy(null); }
  }
  // Finish with proof: photo -> proof-photo upload, GPS -> coords, then PATCH submit.
  async function finish(t: any) {
    setBusy(String(t.id)); setErr(null);
    try {
      const body: any = { action: "submit", proofTimestamp: new Date().toISOString() };
      if (t.proofType === "PHOTO" || t.proofType === "DOCUMENT") {
        const p = await takePhoto();
        if (!p) { setBusy(null); return; }
        const form = new FormData();
        form.append("file", await filePart(p.uri, p.name, p.type), p.name);
        const up = await api<any>(`/api/hr/day/${t.id}/proof-photo`, { method: "POST", form });
        body.proofPhotoPath = up?.path ?? up?.proofPhotoPath ?? up?.url;
      }
      if (t.proofType === "GPS") {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (!perm.granted) throw new Error("Location permission needed.");
        const pos = await Location.getCurrentPositionAsync({});
        body.proofGpsLat = pos.coords.latitude; body.proofGpsLng = pos.coords.longitude;
      }
      await api(`/api/hr/day/${t.id}`, { method: "PATCH", json: body });
      reload();
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not submit."); }
    finally { setBusy(null); }
  }

  const row = (t: any, action?: boolean) => (
    <Card key={t.id}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Ionicons name={action ? "ellipse-outline" : "checkmark-circle"} size={22} color={action ? colors.muted : colors.ok} />
        <View style={{ flex: 1 }}>
          <Txt bold size={13}>{t.title}</Txt>
          <Txt size={10} muted>{[t.kraTag, t.proofType && t.proofType !== "NONE" ? `proof: ${t.proofType.toLowerCase()}` : null].filter(Boolean).join(" · ")}</Txt>
        </View>
        {action ? <Button title="Finish" onPress={() => finish(t)} loading={busy === String(t.id)} /> : null}
      </View>
    </Card>
  );

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Segmented value={tab} onChange={setTab} options={[["today", "Today"], ["add", "Add"], ["done", "Done"]] as const} />
      <ErrorBox message={error ?? err} />
      {loading && !data ? <Loading /> : null}
      {tab === "today" ? (
        <>
          {returned.map((t: any) => <View key={t.id}>{row(t, true)}<Chip label="Returned — redo" tone="danger" /></View>)}
          {pending.map((t: any) => row(t, true))}
          {pending.length + returned.length === 0 && data ? <Empty text="Nothing pending" /> : null}
        </>
      ) : null}
      {tab === "add" ? (
        <>
          <Field label="Task *" value={title} onChangeText={setTitle} />
          <Field label="KRA tag" value={kra} onChangeText={setKra} />
          <Field label="Due (YYYY-MM-DD HH:mm)" icon="time-outline" value={due} onChangeText={setDue} />
          <Txt size={12} bold>Proof</Txt>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>{PROOFS.map((p) => <Chip key={p} label={p.toLowerCase()} active={proofType === p} onPress={() => setProofType(p)} />)}</View>
          <Button title="Add task" icon="add" onPress={add} loading={busy === "add"} disabled={!title.trim()} />
        </>
      ) : null}
      {tab === "done" ? (
        <>
          {submitted.map((t: any) => <View key={t.id}>{row(t)}<Chip label="With manager" tone="warn" /></View>)}
          {verified.map((t: any) => <View key={t.id}>{row(t)}<Chip label="Verified" tone="ok" /></View>)}
          {submitted.length + verified.length === 0 && data ? <Empty text="Nothing completed yet" /> : null}
        </>
      ) : null}
    </Screen>
  );
}
