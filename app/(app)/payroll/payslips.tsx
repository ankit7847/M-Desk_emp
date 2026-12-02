import { useCallback } from "react";
import { Text } from "react-native";
import { api } from "@/api/client";
import type { Payslip } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { ErrorBox, Screen } from "@/ui";
import { colors, fonts } from "@/ui/theme";
import { monthCard, PayslipCard } from "./index";

// F-02 payslips — clickable month cards open the Payslip Summary (P-03). Falls back to recent months.
export default function Payslips() {
  const load = useCallback(() => api<Payslip[] | { payslips: Payslip[] }>("/api/hr/me/payslips").then((r) => (Array.isArray(r) ? r : r.payslips ?? [])), []);
  const { data, error, loading, reload } = useLoad(load);
  const cards = data && data.length === 0 ? [monthCard(1), monthCard(2), monthCard(3)] : data ?? [];

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />
      <Text style={{ fontFamily: fonts.bold, fontSize: 20, color: colors.text }}>Payslips</Text>
      {cards.map((p) => <PayslipCard key={p.id} p={p} />)}
    </Screen>
  );
}
