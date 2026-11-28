import { useCallback } from "react";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import type { Payslip } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { inr } from "@/lib/format";
import { Card, Chip, Empty, ErrorBox, Row, Screen, Txt } from "@/ui";

// P-02 list of payslips; tap opens P-03.
export default function Payslips() {
  const router = useRouter();
  const load = useCallback(() => api<Payslip[] | { payslips: Payslip[] }>("/api/hr/me/payslips").then((r) => (Array.isArray(r) ? r : r.payslips ?? [])), []);
  const { data, error, loading, reload } = useLoad(load);
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />
      {data?.length === 0 ? <Empty text="No payslips yet" /> : null}
      {data?.map((p) => (
        <Card key={p.id}>
          <Row>
            <Txt bold>{p.month}</Txt>
            <Row>
              <Txt>{inr(p.net)}</Txt>
              {p.status ? <Chip label={p.status} onPress={() => router.push(`/payslip/${p.id}`)} /> : null}
            </Row>
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
