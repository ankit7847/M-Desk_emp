import { useCallback } from "react";
import { Text, View } from "react-native";
import { api } from "@/api/client";
import type { Payslip } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { inr } from "@/lib/format";
import { Empty, ErrorBox, Eyebrow, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

// F-01 salary: built from the latest payslip (the API has no CTC or employer contribution figures: GAP-08).
export default function Salary() {
  const load = useCallback(() => api<Payslip[] | { payslips: Payslip[] }>("/api/hr/me/payslips").then((r) => (Array.isArray(r) ? r : r.payslips ?? [])), []);
  const { data, error, loading, reload } = useLoad(load);
  const p = data?.[0];
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />
      {data && !p ? <Empty text="No payslip yet" /> : null}
      {p ? (
        <>
          <View style={{ backgroundColor: colors.primary, borderRadius: radius.lg, padding: 16, gap: 4 }}>
            <Text style={{ color: "#BFD9CB", fontFamily: fonts.regular, fontSize: 11 }}>Monthly gross · {p.month}</Text>
            <Text style={{ color: "#fff", fontFamily: fonts.bold, fontSize: 26 }}>{inr(p.gross)}</Text>
            <Text style={{ color: "#BFD9CB", fontFamily: fonts.regular, fontSize: 10 }}>From your latest payslip</Text>
          </View>
          <Eyebrow text="Monthly earnings" />
          <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
            {(p.earnings ?? []).map((e, i) => (
              <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                <Txt size={12} muted>{e.label}</Txt>
                <Txt size={12} bold>{inr(e.amount)}</Txt>
              </View>
            ))}
            {!(p.earnings ?? []).length ? <View style={{ padding: 12 }}><Txt size={12} muted>Earnings breakdown appears here once payroll adds it.</Txt></View> : null}
          </View>
        </>
      ) : null}
    </Screen>
  );
}
