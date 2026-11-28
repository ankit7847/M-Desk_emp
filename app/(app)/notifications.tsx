import { useCallback } from "react";
import { Pressable } from "react-native";
import { api } from "@/api/client";
import type { Notification } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { Card, Empty, ErrorBox, Loading, Screen, Txt, Button } from "@/ui";
import { fmtDate } from "@/lib/format";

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
      {data && data.length > 0 ? <Button title="Mark all as read" variant="outline" onPress={markAll} /> : null}
      {data?.map((n) => (
        <Pressable key={n.id} onPress={() => markOne(n.id)}>
          <Card style={n.readAt ? undefined : { borderColor: "#0F4D34" }}>
            <Txt bold>{n.title}</Txt>
            {n.body ? <Txt muted>{n.body}</Txt> : null}
            <Txt size={11} muted>{fmtDate(n.createdAt)}</Txt>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
