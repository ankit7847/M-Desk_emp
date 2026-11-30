import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import { downloadAndShare } from "@/lib/files";
import { useLoad } from "@/lib/useLoad";
import { cap, listOf } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { Button, Chip, Empty, ErrorBox, IconBubble, Loading, Txt } from "@/ui";
import { ProfileShell, SheetHeading } from "@/ui/profile";
import { colors, tints } from "@/ui/theme";

// My uploaded documents (same source as the Documents module); uploading happens there.
export default function ProfileDocuments() {
  const router = useRouter();
  const load = useCallback(() => api<any>("/api/hr/me/documents"), []);
  const { data, error, loading, reload } = useLoad(load);
  const docs = listOf(data, "documents", "docs", "rows");
  const [err, setErr] = useState<string | null>(null);

  async function open(d: any) {
    setErr(null);
    try { await downloadAndShare(`/api/hr/me/documents/download/${d.documentId ?? d.id}`, `${d.label ?? "document"}.pdf`); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not open."); }
  }

  return (
    <ProfileShell title="Documents" onRefresh={reload} refreshing={loading}>
      <SheetHeading title="My Documents" />
      <ErrorBox message={error ?? err} />
      {loading && !data ? <Loading /> : null}
      {data && !docs.length ? <Empty text="No documents uploaded" /> : null}
      {docs.map((d, i) => (
        <Pressable key={d.id ?? i} onPress={() => open(d)} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
          <IconBubble icon="document-text-outline" tint={tints.blue} size={40} />
          <View style={{ flex: 1 }}>
            <Txt bold size={14}>{d.label ?? "Document"}</Txt>
            <Txt size={11} muted>{[cap(d.category), cap(d.verification), d.expiresAt ? `expires ${fmtDate(d.expiresAt)}` : null].filter(Boolean).join(" · ")}</Txt>
          </View>
          <Chip label="Open" tone="ok" />
        </Pressable>
      ))}
      <View style={{ marginTop: 12 }}>
        <Button title="Upload a document" icon="cloud-upload-outline" variant="outline" onPress={() => router.push("/(app)/documents" as any)} />
      </View>
    </ProfileShell>
  );
}
