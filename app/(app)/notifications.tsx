import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/api/client";
import type { Notification } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { Empty, ErrorBox, IconBubble, Loading, Screen, Txt } from "@/ui";
import { fmtDate } from "@/lib/format";
import { colors, fonts, radius, tints } from "@/ui/theme";

// B-03: newest first. POST { id } marks one, POST { } marks all.
export default function Notifications() {
  const load = useCallback(() => api<Notification[] | { rows: Notification[] }>("/api/notifications").then((r) => (Array.isArray(r) ? r : r.rows ?? [])), []);
  const { data, error, loading, reload } = useLoad(load);

  async function markOne(id: string) {
    await api("/api/notifications/read", { json: { id } }).catch(() => {});
    reload();
  }
  async function markAll() {
    await api("/api/notifications/read", { json: {} }).catch(() => {});
    reload();
  }

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />
      {loading && !data ? <Loading /> : null}
      {data?.length === 0 ? <Empty text="No notifications" /> : null}
      {data && data.length > 0 ? (
        <Pressable onPress={markAll} style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-end" }}>
          <Ionicons name="checkmark-done-outline" size={16} color={colors.primary} />
          <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.primary }}>Mark all as read</Text>
        </Pressable>
      ) : null}
      <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
        {data?.map((n, i) => (
          <Pressable key={n.id} onPress={() => markOne(n.id)} style={{ flexDirection: "row", gap: 12, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border, backgroundColor: n.readAt ? "#fff" : "#F7FBF8" }}>
            <IconBubble icon="notifications-outline" tint={tints.green} size={36} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt bold size={13}>{n.title}</Txt>
              {n.body ? <Txt size={11} muted>{n.body}</Txt> : null}
            </View>
            <View style={{ alignItems: "flex-end", gap: 4 }}>
              <Txt size={10} muted>{fmtDate(n.createdAt)}</Txt>
              {!n.readAt ? <View style={{ backgroundColor: colors.okBg, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999 }}><Text style={{ fontFamily: fonts.bold, fontSize: 9, color: colors.ok }}>NEW</Text></View> : null}
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
