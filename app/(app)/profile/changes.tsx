import { useCallback } from "react";
import { Text, View } from "react-native";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { fmtDate } from "@/lib/format";
import { Empty, ErrorBox, IconBubble, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius, tints } from "@/ui/theme";

const PILL: Record<string, { bg: string; fg: string; label: string }> = {
  PENDING: { bg: colors.warnBg, fg: colors.warn, label: "Pending" },
  APPROVED: { bg: colors.okBg, fg: colors.ok, label: "Approved" },
  REJECTED: { bg: colors.dangerBg, fg: colors.danger, label: "Rejected" },
};

// M-03 change request status (own requests, latest 50).
export default function Changes() {
  const load = useCallback(() => api<any>("/api/profile/changes").then((r) => (Array.isArray(r) ? r : r?.requests ?? r?.rows ?? []) as any[]), []);
  const { data, error, loading, reload } = useLoad(load);
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />
      {loading && !data ? <Loading /> : null}
      {data?.length === 0 ? <Empty text="No change requests yet" /> : null}
      <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
        {data?.map((c, i) => {
          const pill = PILL[c.status] ?? PILL.PENDING;
          return (
            <View key={c.id ?? i} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
              <IconBubble icon="create-outline" tint={tints.green} size={36} />
              <View style={{ flex: 1 }}>
                <Txt bold size={13}>{String(c.section ?? "").replace(/^./, (x: string) => x.toUpperCase())}</Txt>
                <Txt size={10} muted>{c.note ?? c.decisionNote ?? (c.createdAt ? `Sent ${fmtDate(c.createdAt)}` : "")}</Txt>
              </View>
              <View style={{ backgroundColor: pill.bg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 9, color: pill.fg }}>{pill.label}</Text></View>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}
