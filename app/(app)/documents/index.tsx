import { useCallback, useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { api } from "@/api/client";
import { downloadAndShare } from "@/lib/files";
import { useLoad } from "@/lib/useLoad";
import { cap, listOf } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { ErrorBox, IconBubble, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius, tints } from "@/ui/theme";

// J-01..J-03 HR documents and personal messages (HR letters), with search.
export default function Documents() {
  const [tab, setTab] = useState<"docs" | "messages">("docs");
  const [query, setQuery] = useState("");
  const load = useCallback(() => api<any>("/api/hr/me/documents"), []);
  const { data, error, loading, reload } = useLoad(load);
  const [err, setErr] = useState<string | null>(null);

  const docs = listOf(data, "documents", "docs", "rows");
  const messages = listOf(data, "letters", "messages", "personalMessages");
  const isDocs = tab === "docs";
  const items = isDocs ? docs : messages;

  const titleOf = (d: any) => d.label ?? (d.type ? `${cap(d.type)} letter` : d.reference ?? "Document");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((d: any) => `${titleOf(d)} ${d.category ?? ""} ${d.reference ?? ""}`.toLowerCase().includes(q));
  }, [items, query]);

  async function open(d: any) {
    setErr(null);
    try { await downloadAndShare(`/api/hr/me/documents/download/${d.documentId ?? d.id}`, `${titleOf(d)}.pdf`); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not open."); }
  }

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Stack.Screen options={{ title: isDocs ? "HR Documents" : "Personal Message" }} />

      {/* search */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#E7EAF0", borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12 }}>
        <Ionicons name="search" size={20} color={colors.muted} />
        <TextInput
          placeholder="Search"
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          style={{ flex: 1, fontFamily: fonts.serif, fontStyle: "italic", fontSize: 16, color: colors.text, padding: 0 }}
        />
      </View>

      {/* Documents / Personal Message toggle */}
      <View style={{ flexDirection: "row", backgroundColor: "#FBF2DD", borderRadius: radius.md, padding: 4 }}>
        {(["docs", "messages"] as const).map((v) => {
          const on = tab === v;
          return (
            <Pressable key={v} onPress={() => setTab(v)} style={{ flex: 1, backgroundColor: on ? colors.accent : "transparent", borderRadius: radius.sm, paddingVertical: 13, alignItems: "center" }}>
              <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 16, color: on ? "#fff" : colors.text }}>{v === "docs" ? "Documents" : "Personal Message"}</Text>
            </Pressable>
          );
        })}
      </View>

      <ErrorBox message={error ?? err} />
      {loading && !data ? <Loading /> : null}

      {data && filtered.length === 0 ? (
        <View style={{ paddingVertical: 120, alignItems: "center" }}>
          <Text style={{ fontFamily: fonts.regular, fontSize: 18, color: "#5C7691" }}>You have no documents available</Text>
        </View>
      ) : null}

      {filtered.length ? (
        <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
          {filtered.map((d: any, i: number) => (
            <Pressable key={d.id ?? i} onPress={() => open(d)} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
              <IconBubble icon={isDocs ? "document-text-outline" : "mail-outline"} tint={isDocs ? tints.blue : tints.purple} size={36} />
              <View style={{ flex: 1 }}>
                <Txt bold size={13}>{titleOf(d)}</Txt>
                <Txt size={10} muted>{[isDocs ? cap(d.category) : d.reference, isDocs ? cap(d.verification) : cap(d.status), d.expiresAt ? `expires ${fmtDate(d.expiresAt)}` : d.sentAt ? fmtDate(d.sentAt) : null].filter(Boolean).join(" · ")}</Txt>
              </View>
              <Ionicons name="download-outline" size={20} color={colors.primary} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
