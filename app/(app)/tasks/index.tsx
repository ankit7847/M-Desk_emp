import { useCallback } from "react";
import { View } from "react-native";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { Card, Chip, Loading, Screen, Txt } from "@/ui";

// My Feedback Tickets — list of the employee's submitted tickets.
export default function MyTickets() {
  const load = useCallback(() => api<any>("/api/hr/timesheet?mine=true"), []);
  const { data, loading, reload } = useLoad(load);
  const items = listOf(data, "tickets", "timesheet", "items", "rows");

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      {loading && !data ? <Loading /> : null}
      {!loading && items.length === 0 ? (
        <View style={{ paddingVertical: 150, alignItems: "center", gap: 4, paddingHorizontal: 16 }}>
          <Txt size={17} muted>No ticket found.</Txt>
          <Txt size={17} muted style={{ textAlign: "center" }}>Click on Submit tab below to create a ticket.</Txt>
        </View>
      ) : null}
      {items.map((t: any, i: number) => (
        <Card key={t.id ?? i}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Txt bold size={13}>{t.subject ?? t.title ?? "Ticket"}</Txt>
            {t.status ? <Chip label={String(t.status).toLowerCase()} tone={t.status === "RESOLVED" || t.status === "CLOSED" ? "ok" : "warn"} /> : null}
          </View>
          {t.description ? <Txt size={11} muted>{t.description}</Txt> : null}
          {t.createdAt ? <Txt size={10} muted>{fmtDate(t.createdAt)}</Txt> : null}
        </Card>
      ))}
    </Screen>
  );
}
