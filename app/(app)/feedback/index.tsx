import { useCallback } from "react";
import { View } from "react-native";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { Card, Chip, Loading, Screen, Txt } from "@/ui";

// My Feedback Tickets — list of the employee's submitted tickets.
export default function MyTickets() {
  const load = useCallback(() => api<any>(`/api/feedback?year=${new Date().getFullYear()}`), []);
  const { data, loading, reload } = useLoad(load);
  const items = listOf(data, "feedback", "tickets", "items", "rows");

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      {loading && !data ? <Loading /> : null}
      {!loading && items.length === 0 ? (
        <View style={{ paddingVertical: 150, alignItems: "center", gap: 4, paddingHorizontal: 16 }}>
          <Txt size={17} muted>No ticket found.</Txt>
          <Txt size={17} muted style={{ textAlign: "center" }}>Click on Submit tab below to create a ticket.</Txt>
        </View>
      ) : null}
      {items.map((f: any, i: number) => (
        <Card key={f.id ?? i}>
          <Txt bold size={13}>{f.subject ?? f.title ?? "Ticket"}</Txt>
          {f.description ? <Txt size={11} muted>{f.description}</Txt> : null}
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <Chip label={String(f.status ?? "OPEN").toLowerCase()} tone={f.status === "RESOLVED" || f.status === "CLOSED" ? "ok" : "warn"} />
            {f.createdAt ? <Txt size={10} muted>{fmtDate(f.createdAt)}</Txt> : null}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
