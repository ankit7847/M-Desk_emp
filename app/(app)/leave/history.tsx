import { useCallback, useState } from "react";
import { View } from "react-native";
import { api, ApiError } from "@/api/client";
import type { LeaveRequest } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { fmtDate } from "@/lib/format";
import { Button, Card, Chip, Empty, ErrorBox, Row, Screen, Txt } from "@/ui";

// L-03 my requests, L-04 cancel.
export default function LeaveHistory() {
  const load = useCallback(() => api<LeaveRequest[] | { requests: LeaveRequest[] }>("/api/hr/leave").then((r) => (Array.isArray(r) ? r : r.requests ?? [])), []);
  const { data, error, loading, reload } = useLoad(load);
  const [err, setErr] = useState<string | null>(null);

  async function cancel(id: string) {
    try { await api(`/api/hr/leave/${id}`, { json: { action: "CANCEL" } }); reload(); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not cancel."); }
  }
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error ?? err} />
      {data?.length === 0 ? <Empty text="No leave requests" /> : null}
      {data?.map((l) => (
        <Card key={l.id}>
          <Row>
            <View style={{ flex: 1 }}>
              <Txt bold>{l.leaveType} · {l.days} day(s)</Txt>
              <Txt size={12} muted>{fmtDate(l.startDate)} – {fmtDate(l.endDate)}</Txt>
            </View>
            <Chip label={l.status} tone={l.status === "APPROVED" ? "ok" : l.status === "PENDING" ? "warn" : "muted"} />
          </Row>
          {l.status === "PENDING" ? <Button title="Cancel" variant="outline" onPress={() => cancel(l.id)} /> : null}
        </Card>
      ))}
    </Screen>
  );
}
