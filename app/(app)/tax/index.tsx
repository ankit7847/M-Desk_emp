import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { inr } from "@/lib/format";
import { ErrorBox, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

// Financial year (Apr–Mar) label like "2026-27" for `offset` years before the current one.
function fyLabel(offset = 0) {
  const d = new Date();
  const start = (d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1) - offset;
  return `${start}-${String(start + 1).slice(2)}`;
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Txt size={15} muted>{label}</Txt>
      <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.primary }}>{value}</Text>
    </View>
  );
}

// Income Tax: IT Declaration summary + Investment Proof, by financial year.
// TODO(api): confirm tax declaration keys (regime, netTaxableIncome, netTaxPayable).
export default function Tax() {
  const load = useCallback(() => api<any>("/api/hr/me/payslips"), []);
  const { data, error, loading, reload } = useLoad(load);
  const [tab, setTab] = useState<"declaration" | "proof">("declaration");
  const [fy, setFy] = useState(fyLabel(0));
  const [fyOpen, setFyOpen] = useState(false);
  const years = [fyLabel(0), fyLabel(1), fyLabel(2)];

  const t = data?.taxSummary ?? data?.declaration ?? data?.taxDeclaration ?? {};
  const regime = t.regime ?? t.taxRegime ?? "New Tax Regime";
  const taxable = t.netTaxableIncome ?? t.taxableIncome ?? data?.ytd?.taxableIncome;
  const payable = t.netTaxPayable ?? t.taxPayable ?? data?.ytd?.tds;

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />

      {/* FY selector */}
      <View style={{ alignItems: "center" }}>
        <Pressable onPress={() => setFyOpen((o) => !o)} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.text }}>Investments - {fy}</Text>
          <Ionicons name={fyOpen ? "caret-up" : "caret-down"} size={14} color={colors.text} />
        </Pressable>
        {fyOpen ? (
          <View style={{ marginTop: 8, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: "hidden", minWidth: 160 }}>
            {years.map((y) => (
              <Pressable key={y} onPress={() => { setFy(y); setFyOpen(false); }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 11, paddingHorizontal: 16 }}>
                <Text style={{ fontFamily: y === fy ? fonts.bold : fonts.regular, fontSize: 14, color: colors.text }}>{y}</Text>
                {y === fy ? <Ionicons name="checkmark" size={16} color={colors.primary} /> : null}
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      {/* IT Declaration / Investment Proof toggle */}
      <View style={{ flexDirection: "row", backgroundColor: "#FBF2DD", borderRadius: radius.md, padding: 4 }}>
        {(["declaration", "proof"] as const).map((v) => {
          const on = tab === v;
          return (
            <Pressable key={v} onPress={() => setTab(v)} style={{ flex: 1, backgroundColor: on ? colors.accent : "#fff", borderRadius: radius.sm, paddingVertical: 11, alignItems: "center" }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: on ? "#fff" : colors.text }}>{v === "declaration" ? "IT Declaration" : "Investment Proof"}</Text>
            </Pressable>
          );
        })}
      </View>

      {loading && !data ? <Loading /> : null}

      {/* Summary — shown on both IT Declaration and Investment Proof */}
      <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 16 }}>
        <Txt bold size={18}>Summary</Txt>
        <View style={{ gap: 4 }}>
          <Txt size={15} muted>Tax Regime</Txt>
          <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.primary }}>{regime}</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Metric label="Net Taxable Income" value={taxable != null ? inr(Number(taxable)) : "—"} />
          <Metric label="Net Tax Payable" value={payable != null ? inr(Number(payable)) : "—"} />
        </View>
      </View>
    </Screen>
  );
}
