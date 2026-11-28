import { useState } from "react";
import { api, ApiError } from "@/api/client";
import { useMe } from "@/auth/session";
import { todayIST } from "@/lib/format";
import { Button, Card, Chip, ErrorBox, Field, Row, Screen, Txt } from "@/ui";

// L-02 apply. Two steps against the same endpoint: preview (dry run) then submit.
// TODO(api): confirm the preview flag name with the backend; "preview: true" is assumed.
export default function Apply() {
  const me = useMe();
  const types = (me.leaveBalance?.rows ?? []).map((r) => String(r.leaveType ?? r.type ?? r.label));
  const [leaveType, setLeaveType] = useState(types[0] ?? "");
  const [startDate, setStart] = useState(todayIST());
  const [endDate, setEnd] = useState(todayIST());
  const [halfDay, setHalf] = useState(false);
  const [reason, setReason] = useState("");
  const [preview, setPreview] = useState<{ days?: number; message?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const body = { leaveType, startDate, endDate, halfDay, reason };

  async function check() {
    setBusy(true); setErr(null); setDone(false);
    try { setPreview(await api("/api/hr/leave", { json: { ...body, preview: true } })); }
    catch (e) { setPreview(null); setErr(e instanceof ApiError ? e.message : "Could not reach the server."); }
    finally { setBusy(false); }
  }
  async function submit() {
    setBusy(true); setErr(null);
    try { await api("/api/hr/leave", { json: body }); setDone(true); setPreview(null); setReason(""); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not reach the server."); }
    finally { setBusy(false); }
  }

  return (
    <Screen>
      <Row style={{ flexWrap: "wrap", justifyContent: "flex-start" }}>
        {types.map((t) => <Chip key={t} label={t} active={leaveType === t} onPress={() => setLeaveType(t)} />)}
      </Row>
      <Field label="From (YYYY-MM-DD)" value={startDate} onChangeText={setStart} />
      <Field label="To (YYYY-MM-DD)" value={endDate} onChangeText={setEnd} />
      <Chip label="Half day" active={halfDay} onPress={() => setHalf(!halfDay)} />
      <Field label="Reason" value={reason} onChangeText={setReason} multiline />
      <ErrorBox message={err} />
      {preview ? <Card><Txt bold>{preview.days ?? "?"} day(s) will be deducted</Txt>{preview.message ? <Txt muted>{preview.message}</Txt> : null}</Card> : null}
      {done ? <Card><Txt bold>Leave request submitted</Txt></Card> : null}
      {preview ? <Button title="Submit request" onPress={submit} loading={busy} /> : <Button title="Check days" onPress={check} loading={busy} disabled={!leaveType || reason.trim().length < 3} />}
    </Screen>
  );
}
