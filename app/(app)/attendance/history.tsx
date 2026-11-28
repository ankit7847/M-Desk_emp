import { useCallback, useState } from "react";
import { View } from "react-native";
import { api } from "@/api/client";
import type { AttendanceRecord, ClockState, Punch } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { addMonths, fmtDate, fmtTime, monthIST } from "@/lib/format";
import { punchAction, punchAt } from "@/lib/clock";
import { Button, Card, Chip, Empty, ErrorBox, Loading, Row, Screen, Txt } from "@/ui";

const TONE: Record<string, "ok" | "warn" | "danger" | "muted"> = { PRESENT: "ok", LATE: "warn", ABSENT: "danger", HALF_DAY: "warn", ON_LEAVE: "muted", HOLIDAY: "muted" };

// C-05 punch history, C-06 attendance calendar (month=YYYY-MM on every call).
export default function History() {
  const [month, setMonth] = useState(monthIST());
  const [view, setView] = useState<"list" | "calendar">("list");

  const load = useCallback(async () => {
    const [clock, att] = await Promise.all([
      api<ClockState>("/api/hr/me/clock", { query: { month } }),
      api<{ records?: AttendanceRecord[]; rows?: AttendanceRecord[] } | AttendanceRecord[]>("/api/hr/me/attendance", { query: { month } }),
    ]);
    const records = Array.isArray(att) ? att : att.records ?? att.rows ?? [];
    return { punches: [...((clock.punches ?? []) as Punch[])].sort((a, b) => punchAt(b).localeCompare(punchAt(a))), records };
  }, [month]);
  const { data, error, loading, reload } = useLoad(load);

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Row>
        <Button title="‹" variant="outline" onPress={() => setMonth(addMonths(month, -1))} />
        <Txt bold>{month}</Txt>
        <Button title="›" variant="outline" onPress={() => setMonth(addMonths(month, 1))} disabled={month >= monthIST()} />
      </Row>
      <Row style={{ justifyContent: "flex-start" }}>
        <Chip label="History" active={view === "list"} onPress={() => setView("list")} />
        <Chip label="Attendance Calendar" active={view === "calendar"} onPress={() => setView("calendar")} />
      </Row>
      <ErrorBox message={error} />
      {loading && !data ? <Loading /> : null}
      {view === "list" ? (
        data?.punches.length ? (
          data.punches.map((p, i) => (
            <Card key={p.id ?? i}>
              <Row>
                <View>
                  <Txt bold>{fmtDate(punchAt(p))} · {fmtTime(punchAt(p))}</Txt>
                  <Txt size={12} muted>{p.place ?? ""}</Txt>
                </View>
                <Row>
                  <Chip label={punchAction(p) || "—"} />
                  {p.verdict || p.status ? <Chip label={String(p.verdict ?? p.status)} tone={/VERIFIED/.test(String(p.verdict ?? p.status)) ? "ok" : "warn"} /> : null}
                </Row>
              </Row>
            </Card>
          ))
        ) : data ? <Empty text="No punches this month" /> : null
      ) : (
        <View style={{ gap: 6 }}>
          {data?.records.map((r) => (
            <Card key={r.date}>
              <Row>
                <Txt>{fmtDate(r.date)}</Txt>
                <Chip label={r.status} tone={TONE[r.status] ?? "muted"} />
              </Row>
            </Card>
          ))}
          {data && data.records.length === 0 ? <Empty text="No records this month" /> : null}
        </View>
      )}
    </Screen>
  );
}
