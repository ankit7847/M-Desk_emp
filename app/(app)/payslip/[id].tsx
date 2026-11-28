import { useCallback, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { api, apiRaw } from "@/api/client";
import type { Payslip } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { inr } from "@/lib/format";
import { Button, Card, ErrorBox, Loading, Row, Screen, Txt } from "@/ui";

// P-03 detail, P-04 PDF download + share sheet.
export default function PayslipDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => api<Payslip>(`/api/hr/payslips/${id}`), [id]);
  const { data: p, error } = useLoad(load);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function pdf() {
    setBusy(true); setErr(null);
    try {
      const res = await apiRaw(`/api/hr/payslips/${id}/pdf`);
      const bytes = new Uint8Array(await res.arrayBuffer());
      const file = new File(Paths.cache, `payslip-${p?.month ?? id}.pdf`);
      if (file.exists) file.delete();
      file.create();
      file.write(bytes);
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType: "application/pdf" });
      else setErr("Sharing is not available on this device.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not download the payslip.");
    } finally { setBusy(false); }
  }

  return (
    <Screen>
      <ErrorBox message={error ?? err} />
      {!p && !error ? <Loading /> : null}
      {p ? (
        <>
          <Card>
            <Txt muted>{p.month}</Txt>
            <Txt bold size={26}>{inr(p.net)}</Txt>
            <Txt size={12} muted>Paid days {p.paidDays ?? "—"} / {p.daysInMonth ?? "—"}</Txt>
          </Card>
          <Card>
            <Txt bold>Earnings</Txt>
            {(p.earnings ?? []).map((e, i) => <Row key={i}><Txt>{e.label}</Txt><Txt>{inr(e.amount)}</Txt></Row>)}
            <Row><Txt bold>Gross</Txt><Txt bold>{inr(p.gross)}</Txt></Row>
          </Card>
          <Card>
            <Txt bold>Deductions</Txt>
            <Row><Txt>TDS</Txt><Txt>{inr(p.tds)}</Txt></Row>
            <Row><Txt bold>Total</Txt><Txt bold>{inr(p.deductions)}</Txt></Row>
          </Card>
          <Button title="Download PDF" onPress={pdf} loading={busy} />
        </>
      ) : null}
    </Screen>
  );
}
