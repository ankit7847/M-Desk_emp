import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { Empty, ErrorBox, IconBubble, Loading, Screen, Txt } from "@/ui";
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

function Row({ r, action, onPress }: { r: PolicyRow; action: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }}>
      <IconBubble icon={action ? "document-text-outline" : "shield-checkmark-outline"} tint={action ? tints.amber : tints.green} size={38} />
      <View style={{ flex: 1 }}>
        <Txt bold size={13}>{r.title}{!action && r.version ? <Text style={{ fontFamily: fonts.regular, fontSize: 10, color: colors.muted }}>  v{r.version}</Text> : null}</Txt>
        {action ? <Txt size={10} muted>{r.version ? `v${r.version}` : ""}{r.mandatory ? " · mandatory" : ""}</Txt> : null}
      </View>
      {action ? <Ionicons name="chevron-forward" size={16} color={colors.muted} /> : <View style={{ backgroundColor: colors.okBg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 9, color: colors.ok }}>Acknowledged</Text></View>}
    </Pressable>
  );
}

// J-04 policy list: "Action needed" on top, then acknowledged ones.
export default function PolicyList() {
  const router = useRouter();
  const load = useCallback(() => api<unknown>("/api/hr/me/policies").then(toPolicyRows), []);
  const { data, error, loading, reload } = useLoad(load);
  const todo = (data ?? []).filter((r) => !r.acknowledgedAt);
  const done = (data ?? []).filter((r) => r.acknowledgedAt);
  const open = (r: PolicyRow) => router.push({ pathname: "/(app)/policies/[id]", params: { id: r.policyId, assignment: r.assignmentId, ack: r.acknowledgedAt ? "1" : "" } } as any);
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />
      {loading && !data ? <Loading /> : null}
      {data?.length === 0 ? <Empty text="No policies assigned" /> : null}
      {todo.length ? (
        <>
          <Text style={{ fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1, color: "#B54708" }}>ACTION NEEDED · {todo.length}</Text>
          <View style={{ backgroundColor: "#FFF8EA", borderRadius: radius.md, borderWidth: 1, borderColor: "#F3DFB5" }}>
            {todo.map((r, i) => <View key={r.assignmentId} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: "#F3DFB5" }}><Row r={r} action onPress={() => open(r)} /></View>)}
          </View>
        </>
      ) : null}
      {done.length ? (
        <>
          <Text style={{ fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1, color: colors.muted }}>ACKNOWLEDGED</Text>
          <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
            {done.map((r, i) => <View key={r.assignmentId} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}><Row r={r} action={false} onPress={() => open(r)} /></View>)}
          </View>
        </>
      ) : null}
      <Pressable onPress={() => router.push("/(app)/policies/posh" as any)} style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12 }}>
        <IconBubble icon="lock-closed-outline" tint={tints.purple} size={38} />
        <View style={{ flex: 1 }}><Txt bold size={13}>POSH · Safe workplace</Txt><Txt size={10} muted>Committee and confidential complaints</Txt></View>
        <Ionicons name="chevron-forward" size={16} color={colors.muted} />
      </Pressable>
    </Screen>
  );
}
