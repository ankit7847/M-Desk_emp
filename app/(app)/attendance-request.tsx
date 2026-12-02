import { useCallback, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { api, ApiError } from "@/api/client";
import type { Correction } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { fmtDate, todayIST } from "@/lib/format";
import { Button, Card, Chip, Empty, ErrorBox, Field, Row, Screen, Txt } from "@/ui";

const STATUSES = ["PRESENT", "HALF_DAY", "PRESENT_ABSENT", "ABSENT_PRESENT"] as const;

// C-09 submit attendance request (day status + reason), C-10 my requests and cancel.
// A full-screen page pushed over the attendance tabs; opened by tapping a day card
// on the Submit tab, which passes the day as the `date` route param.
export default function AttendanceRequest() {
  const params = useLocalSearchParams<{ date?: string }>();
  const [date, setDate] = useState(params.date || todayIST());
  const [status, setStatus] = useState<string>("PRESENT");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => api<{ mine?: Correction[] } | Correction[]>("/api/hr/attendance/corrections").then((r) => (Array.isArray(r) ? r : r.mine ?? [])), []);
  const { data, error, reload } = useLoad(load);

  async function send() {
    setBusy(true);
    setErr(null);
    try {
      await api("/api/hr/attendance/corrections", { json: { date, status, reason } });
      setReason("");
      reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }
  async function cancel(id: string) {
    try {
      await api(`/api/hr/attendance/corrections/${id}`, { json: { action: "CANCEL" } });
      reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Could not cancel.");
    }
  }

  return (
    <Screen onRefresh={reload}>
      <Card>
        <Txt bold>Submit attendance request</Txt>
        <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
        <Row style={{ flexWrap: "wrap", justifyContent: "flex-start" }}>
          {STATUSES.map((s) => <Chip key={s} label={s} active={status === s} onPress={() => setStatus(s)} />)}
        </Row>
        <Field label="Reason (3–300 characters)" value={reason} onChangeText={setReason} multiline maxLength={300} />
        <ErrorBox message={err} />
        <Button title="Submit request" onPress={send} loading={busy} disabled={reason.trim().length < 3} />
      </Card>
      <ErrorBox message={error} />
      <Txt bold>My requests</Txt>
      {data?.length === 0 ? <Empty text="No requests yet" /> : null}
      {data?.map((c) => (
        <Card key={c.id}>
          <Row>
            <View style={{ flex: 1 }}>
              <Txt bold>{fmtDate(c.date)} → {c.requestedStatus ?? c.status}</Txt>
              {c.reason ? <Txt size={12} muted>{c.reason}</Txt> : null}
              {c.decisionNote ? <Txt size={12}>{c.decisionNote}</Txt> : null}
            </View>
            <Chip label={c.status} tone={c.status === "APPROVED" ? "ok" : c.status === "PENDING" ? "warn" : "muted"} />
          </Row>
          {c.status === "PENDING" ? <Button title="Cancel request" variant="outline" onPress={() => cancel(c.id)} /> : null}
        </Card>
      ))}
    </Screen>
  );
}
