import { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { ErrorBox, IconBubble, Loading, Txt } from "@/ui";
import { colors, fonts, radius, tints } from "@/ui/theme";

export type PolicyRow = { assignmentId: string; policyId: string; title: string; version?: string; summary?: string; mandatory?: boolean; acknowledgedAt: string | null };

// Tolerant mapper: the list comes as policies[] with the assignment id, acknowledgedAt and the policy fields (flat or nested).
// TODO(api): confirm the exact keys against the live response.
export function toPolicyRows(raw: any): PolicyRow[] {
  const list: any[] = Array.isArray(raw) ? raw : raw?.policies ?? raw?.rows ?? [];
  return list.map((r) => {
    const p = r.policy ?? r;
    return { assignmentId: String(r.assignmentId ?? r.id), policyId: String(p.policyId ?? p.id ?? r.policyId), title: p.title ?? r.title ?? "Policy", version: p.version ?? r.version, summary: p.summary ?? r.summary, mandatory: p.mandatory ?? r.mandatory, acknowledgedAt: r.acknowledgedAt ?? null };
  });
}

type Tab = "pending" | "acknowledged";

function Row({ r, pending, onPress }: { r: PolicyRow; pending: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 }}>
      <IconBubble icon={pending ? "document-text-outline" : "shield-checkmark-outline"} tint={pending ? tints.amber : tints.green} size={38} />
      <View style={{ flex: 1 }}>
        <Txt bold size={14}>{r.title}</Txt>
        <Txt size={11} muted>{[r.version ? `v${r.version.replace(/^v/i, "")}` : "", pending && r.mandatory ? "Mandatory" : "", !pending ? "Acknowledged" : ""].filter(Boolean).join(" · ")}</Txt>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.muted} />
    </Pressable>
  );
}

// J-04 policy list: Pending / Acknowledged tabs with search.
export default function PolicyList() {
  const router = useRouter();
  const load = useCallback(() => api<unknown>("/api/hr/me/policies").then(toPolicyRows), []);
  const { data, error, loading, reload } = useLoad(load);
  const [tab, setTab] = useState<Tab>("pending");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? [])
      .filter((r) => (tab === "pending" ? !r.acknowledgedAt : !!r.acknowledgedAt))
      .filter((r) => !q || r.title.toLowerCase().includes(q) || (r.summary ?? "").toLowerCase().includes(q));
  }, [data, tab, query]);

  const open = (r: PolicyRow) => router.push({ pathname: "/(app)/policies/[id]", params: { id: r.policyId, assignment: r.assignmentId, ack: r.acknowledgedAt ? "1" : "" } } as any);

  return (
    <View style={{ flex: 1, backgroundColor: colors.primary }}>
      <View style={{ flex: 1, backgroundColor: "#fff", borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: "hidden" }}>
        <ScrollView
          contentContainerStyle={{ padding: 12, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />}
        >
          <View style={{ flexDirection: "row", backgroundColor: colors.policyMuted, borderRadius: radius.sm, padding: 6 }}>
            {(["pending", "acknowledged"] as const).map((t) => {
              const active = tab === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setTab(t)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  style={{ flex: 1, paddingVertical: 12, alignItems: "center", borderRadius: radius.sm, backgroundColor: active ? colors.primary : "transparent" }}
                >
                  <Text style={{ fontFamily: fonts.medium, fontSize: 16, color: active ? "#fff" : colors.text }}>{t === "pending" ? "Pending" : "Acknowledged"}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ marginTop: 24, marginHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.policyMuted, borderRadius: radius.sm, paddingHorizontal: 14, height: 46 }}>
            <Ionicons name="search" size={20} color="#4A4F57" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search"
              placeholderTextColor="#4A4F57"
              returnKeyType="search"
              style={{ flex: 1, fontFamily: fonts.regular, fontSize: 17, color: colors.text, paddingVertical: 0, outlineStyle: "none" } as any}
            />
          </View>

          <View style={{ marginHorizontal: 12, marginTop: 8 }}>
            <ErrorBox message={error} />
            {loading && !data ? <Loading /> : null}
            {data && rows.length === 0 ? (
              <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: "#3A3F45", textAlign: "center", marginTop: 40 }}>
                {query.trim() ? "No policy matches your search" : "You have no Company policy available"}
              </Text>
            ) : null}
            {rows.map((r, i) => (
              <View key={r.assignmentId} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                <Row r={r} pending={tab === "pending"} onPress={() => open(r)} />
              </View>
            ))}
          </View>

          <Pressable onPress={() => router.push("/(app)/policies/posh" as any)} style={{ marginHorizontal: 12, marginTop: 32, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12 }}>
            <IconBubble icon="lock-closed-outline" tint={tints.purple} size={38} />
            <View style={{ flex: 1 }}><Txt bold size={13}>POSH · Safe workplace</Txt><Txt size={10} muted>Committee and confidential complaints</Txt></View>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </Pressable>
        </ScrollView>
      </View>
    </View>
  );
}
