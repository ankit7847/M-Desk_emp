import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { inr } from "@/lib/format";
import { Button, Empty, ErrorBox, IconBubble, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius, tints } from "@/ui/theme";

export const CLAIM_PILL: Record<string, { bg: string; fg: string; label: string }> = {
  PENDING: { bg: colors.warnBg, fg: colors.warn, label: "With HR" },
  APPROVED: { bg: colors.okBg, fg: colors.ok, label: "Approved" },
  PAID: { bg: colors.okBg, fg: colors.ok, label: "Paid" },
  REJECTED: { bg: colors.dangerBg, fg: colors.danger, label: "Returned" },
  CANCELLED: { bg: "#EEF0EA", fg: colors.muted, label: "Cancelled" },
};

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flex: 1, backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 10, alignItems: "center" }}>
      <Txt bold size={14}>{inr(value)}</Txt>
      <Txt size={10} muted>{label}</Txt>
    </View>
  );
}

// H-01 my claims. TODO(api): confirm keys (mine[], totals { claimedThisYear, paidThisYear, inProcess }).
export default function Claims() {
  const router = useRouter();
  const load = useCallback(() => api<any>("/api/hr/claims"), []);
  const { data, error, loading, reload } = useLoad(load);
  const mine = listOf(data, "mine", "claims", "rows");
  const t = data?.summary ?? data?.totals ?? {};
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Stat label="Claimed" value={Number(t.claimedThisYear ?? 0)} />
        <Stat label="Paid" value={Number(t.paidThisYear ?? 0)} />
        <Stat label="In process" value={Number(t.inProcess ?? 0)} />
      </View>
      {loading && !data ? <Loading /> : null}
      {data && mine.length === 0 ? <Empty text="No claims yet" /> : null}
      <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
        {mine.map((c: any, i: number) => {
          const pill = CLAIM_PILL[c.status] ?? CLAIM_PILL.PENDING;
          return (
            <Pressable key={c.id ?? i} onPress={() => router.push(`/(app)/claims/${c.id}` as any)} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
              <IconBubble icon="receipt-outline" tint={tints.green} size={36} />
              <View style={{ flex: 1 }}>
                <Txt bold size={12}>{c.reference} · {c.category}</Txt>
                <Txt size={10} muted>{c.description ?? c.project ?? ""}</Txt>
              </View>
              <View style={{ alignItems: "flex-end", gap: 3 }}>
                <Txt bold size={12}>{inr(c.amount)}</Txt>
                <View style={{ backgroundColor: pill.bg, paddingHorizontal: 8, paddingVertical: 1, borderRadius: 999 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 9, color: pill.fg }}>{pill.label}</Text></View>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Button title="New claim" icon="add" onPress={() => router.push("/(app)/claims/new" as any)} />
    </Screen>
  );
}
