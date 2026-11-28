import { useCallback, useState } from "react";
import { View } from "react-native";
import { api, ApiError } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { Button, Card, Chip, Empty, ErrorBox, Field, Screen, Segmented, Txt } from "@/ui";

const CATS = ["GENERAL", "WORKPLACE", "MANAGER", "SUGGESTION"];
const PRIOS = ["LOW", "MEDIUM", "HIGH"];

// Feedback. TODO(api): confirm categories enum and list key.
export default function Feedback() {
  const [tab, setTab] = useState<"give" | "mine">("give");
  const load = useCallback(() => api<any>(`/api/feedback?year=${new Date().getFullYear()}`), []);
  const { data, error, reload } = useLoad(load);
  const items = listOf(data, "feedback", "items", "rows");
  const [subject, setSubject] = useState(""); const [description, setDesc] = useState("");
  const [category, setCat] = useState("GENERAL"); const [priority, setPrio] = useState("MEDIUM");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);

  async function send() {
    setBusy(true); setErr(null);
    try { await api("/api/feedback", { json: { subject, description, category, priority } }); setSubject(""); setDesc(""); setTab("mine"); reload(); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not send."); }
    finally { setBusy(false); }
  }
  return (
    <Screen onRefresh={reload}>
      <Segmented value={tab} onChange={setTab} options={[["give", "Give feedback"], ["mine", "My feedback"]] as const} />
      <ErrorBox message={error ?? err} />
      {tab === "give" ? (
        <>
          <Txt size={12} bold>Category</Txt>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>{CATS.map((c) => <Chip key={c} label={c.toLowerCase()} active={category === c} onPress={() => setCat(c)} />)}</View>
          <Txt size={12} bold>Priority</Txt>
          <View style={{ flexDirection: "row", gap: 8 }}>{PRIOS.map((c) => <Chip key={c} label={c.toLowerCase()} active={priority === c} onPress={() => setPrio(c)} />)}</View>
          <Field label="Subject *" value={subject} onChangeText={setSubject} maxLength={200} />
          <Field label="Description *" value={description} onChangeText={setDesc} multiline maxLength={1000} />
          <Button title="Send feedback" icon="paper-plane-outline" onPress={send} loading={busy} disabled={!subject.trim() || !description.trim()} />
        </>
      ) : (
        <>
          {items.length === 0 ? <Empty text="No feedback yet" /> : null}
          {items.map((f: any, i: number) => (
            <Card key={f.id ?? i}>
              <Txt bold size={13}>{f.subject}</Txt>
              <Txt size={11} muted>{f.description}</Txt>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Chip label={String(f.status ?? "OPEN").toLowerCase()} tone="warn" />
                {f.createdAt ? <Txt size={10} muted>{fmtDate(f.createdAt)}</Txt> : null}
              </View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
