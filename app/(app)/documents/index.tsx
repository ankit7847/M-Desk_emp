import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { api, ApiError, filePart } from "@/api/client";
import { downloadAndShare, pickFile, takePhoto, type Picked } from "@/lib/files";
import { useLoad } from "@/lib/useLoad";
import { cap, listOf } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { Button, Chip, Empty, ErrorBox, Field, IconBubble, Loading, Screen, Segmented, Txt } from "@/ui";
import { colors, radius, tints } from "@/ui/theme";

const CATS = [["IDENTITY", "Identity"], ["HIRING", "Hiring"], ["ONBOARDING", "Onboarding"]] as const;

// J-01..J-03 documents. TODO(api): confirm keys (documents[], letters[]).
export default function Documents() {
  const [tab, setTab] = useState<"docs" | "letters" | "upload">("docs");
  const load = useCallback(() => api<any>("/api/hr/me/documents"), []);
  const { data, error, loading, reload } = useLoad(load);
  const docs = listOf(data, "documents", "docs", "rows");
  const letters = listOf(data, "letters");
  const [cat, setCat] = useState<string>("IDENTITY");
  const [label, setLabel] = useState("");
  const [exp, setExp] = useState("");
  const [file, setFile] = useState<Picked>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function upload() {
    if (!file) return;
    setBusy(true); setErr(null);
    try {
      const form = new FormData();
      form.append("category", cat); form.append("label", label);
      if (exp) form.append("expiresAt", exp);
      form.append("file", await filePart(file.uri, file.name, file.type), file.name);
      await api("/api/hr/me/documents", { method: "POST", form });
      setLabel(""); setExp(""); setFile(null); setTab("docs"); reload();
    } catch (e) { setErr(e instanceof ApiError ? e.message : "Upload failed."); }
    finally { setBusy(false); }
  }
  async function open(d: any, kind: "doc" | "letter") {
    setErr(null);
    try { await downloadAndShare(kind === "doc" ? `/api/hr/me/documents/download/${d.documentId ?? d.id}` : `/api/hr/me/documents/download/${d.documentId}`, `${d.label ?? d.reference ?? "document"}.pdf`); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not open."); }
  }

  const list = (items: any[], kind: "doc" | "letter", empty: string) => (
    items.length === 0 ? <Empty text={empty} /> : (
      <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
        {items.map((d, i) => (
          <Pressable key={d.id ?? i} onPress={() => open(d, kind)} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
            <IconBubble icon={kind === "doc" ? "document-text-outline" : "mail-outline"} tint={kind === "doc" ? tints.blue : tints.purple} size={36} />
            <View style={{ flex: 1 }}>
              <Txt bold size={12}>{d.label ?? (d.type ? `${cap(d.type)} letter` : "Document")}</Txt>
              <Txt size={10} muted>{[kind === "doc" ? cap(d.category) : d.reference, kind === "doc" ? cap(d.verification) : cap(d.status), d.expiresAt ? `expires ${fmtDate(d.expiresAt)}` : d.sentAt ? fmtDate(d.sentAt) : null].filter(Boolean).join(" · ")}</Txt>
            </View>
            <Chip label="Open" tone="ok" />
          </Pressable>
        ))}
      </View>
    )
  );

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Segmented value={tab} onChange={setTab} options={[["docs", "My documents"], ["letters", "Letters"], ["upload", "Upload"]] as const} />
      <ErrorBox message={error ?? err} />
      {loading && !data ? <Loading /> : null}
      {tab === "docs" ? list(docs, "doc", "No documents uploaded") : null}
      {tab === "letters" ? (
        <>
          {list(letters, "letter", "No letters yet")}
          <Button title="Request a letter (coming soon)" variant="outline" disabled onPress={() => {}} />
        </>
      ) : null}
      {tab === "upload" ? (
        <>
          <Txt size={12} bold>Category</Txt>
          <View style={{ flexDirection: "row", gap: 8 }}>{CATS.map(([v, l]) => <Chip key={v} label={l} active={cat === v} onPress={() => setCat(v)} />)}</View>
          <Field label="Label *" value={label} onChangeText={setLabel} maxLength={120} />
          <Field label="Expires on (YYYY-MM-DD, optional)" icon="calendar-outline" value={exp} onChangeText={setExp} />
          {file ? <Txt size={11}>{file.name}</Txt> : null}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}><Button title="Camera" icon="camera-outline" variant="outline" onPress={async () => { const p = await takePhoto(); if (p) setFile(p); }} /></View>
            <View style={{ flex: 1 }}><Button title="Choose file" icon="attach-outline" variant="outline" onPress={async () => { const p = await pickFile(); if (p) setFile(p); }} /></View>
          </View>
          <Button title="Upload" icon="cloud-upload-outline" onPress={upload} loading={busy} disabled={!file || !label.trim()} />
        </>
      ) : null}
    </Screen>
  );
}
