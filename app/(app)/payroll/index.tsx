import { useCallback } from "react";
import { api } from "@/api/client";
import type { Payslip } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { inr } from "@/lib/format";
import { Card, Empty, ErrorBox, Row, Screen, Txt } from "@/ui";

// P-01 salary summary, taken from the latest payslip (no separate salary endpoint yet).
export default function Salary() {
  const load = useCallback(() => api<Payslip[] | { payslips: Payslip[] }>("/api/hr/me/payslips").then((r) => (Array.isArray(r) ? r : r.payslips ?? [])), []);
  const { data, error, loading, reload } = useLoad(load);
  const p = data?.[0];
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />
      {data && !p ? <Empty text="No payslip yet" /> : null}
      {p ? (
        <Card>
          <Txt muted>{p.month}</Txt>
          <Txt bold size={26}>{inr(p.net)}</Txt>
          <Row><Txt muted>Gross</Txt><Txt>{inr(p.gross)}</Txt></Row>
          <Row><Txt muted>Deductions</Txt><Txt>{inr(p.deductions)}</Txt></Row>
          <Row><Txt muted>TDS</Txt><Txt>{inr(p.tds)}</Txt></Row>
        </Card>
      ) : null}
    </Screen>
  );
}
