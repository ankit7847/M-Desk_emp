import { View } from "react-native";
import { useMe } from "@/auth/session";
import { fmtDate } from "@/lib/format";
import { Card, Empty, Row, Screen, Txt } from "@/ui";

// L-01 balances (from /api/hr/me) and holidays.
export default function LeaveBalance() {
  const me = useMe();
  const rows = me.leaveBalance?.rows ?? [];
  const holidays = (me.holidays ?? []).slice(0, 8);
  return (
    <Screen>
      {rows.length === 0 ? <Empty text="No leave types configured" /> : null}
      {rows.map((r, i) => (
        <Card key={i}>
          <Row>
            <Txt bold>{r.label ?? r.leaveType ?? r.type}</Txt>
            <Txt bold size={18}>{r.remaining}</Txt>
          </Row>
          <Txt size={12} muted>Allowance {r.allowance} · Used {r.used} · Pending {r.pending}</Txt>
        </Card>
      ))}
      <Txt bold>Upcoming holidays</Txt>
      {holidays.map((h, i) => (
        <View key={h.id ?? i}>
          <Row>
            <Txt>{h.name}</Txt>
            <Txt muted>{fmtDate(h.date)}</Txt>
          </Row>
        </View>
      ))}
    </Screen>
  );
}
