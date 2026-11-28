import { useCallback } from "react";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { inr } from "@/lib/format";
import { Card, ErrorBox, IconBubble, Loading, Row, Screen, Txt } from "@/ui";
import { tints } from "@/ui/theme";

// Tax: only YTD TDS is available (payslips). Others need GAP-07.
export default function Tax() {
  const load = useCallback(() => api<any>("/api/hr/me/payslips"), []);
  const { data, error, loading, reload } = useLoad(load);
  const tds = data?.ytd?.tds;
  const later = ["Form 16", "Tax declaration", "Investment proofs"];
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />
      {loading && !data ? <Loading /> : null}
      <Card>
        <Row><Txt size={12} muted>TDS deducted this year</Txt><IconBubble icon="shield-checkmark-outline" tint={tints.green} size={32} /></Row>
        <Txt bold size={22} serif>{tds != null ? inr(tds) : "—"}</Txt>
      </Card>
      {later.map((l) => <Card key={l}><Row><Txt bold size={13}>{l}</Txt><Txt size={11} muted>Not available yet</Txt></Row></Card>)}
    </Screen>
  );
}
