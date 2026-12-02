import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import type { Payslip } from "@/api/types";
import { useMe } from "@/auth/session";
import { useLoad } from "@/lib/useLoad";
import { ErrorBox, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const BLUE = "#3E6FD1";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const p2 = (n: number) => String(n).padStart(2, "0");
const num = (v: any) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const ctcInr = (n: number) => `₹ ${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const ddmmyyyy = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
};

const isoDate = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
// A placeholder payslip card for a completed month `offset` months before today,
// used when the API returns no payslips yet so the section still shows recent months.
export function monthCard(offset: number): Payslip {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return { id: `${d.getFullYear()}-${p2(d.getMonth() + 1)}`, periodStart: isoDate(d), periodEnd: isoDate(end), month: `${MON[d.getMonth()]} ${d.getFullYear()}`, status: "END" };
}

// A clickable payslip month card that opens the Payslip Summary detail.
export function PayslipCard({ p }: { p: Payslip }) {
  const router = useRouter();
  const s = slipParts(p);
  return (
    <Pressable onPress={() => router.push(`/payslip/${p.id}` as any)} android_ripple={{ color: "#E3E8F2" }} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: pressed ? "#F3F6FC" : "#fff", borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 12, opacity: pressed ? 0.9 : 1 })}>
      <View style={{ width: 88, paddingVertical: 14, borderRadius: radius.md, backgroundColor: "#EAF1FB", alignItems: "center" }}>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 20, color: BLUE }}>{s.abbr}</Text>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 13, color: "#9BB2D8" }}>{s.year}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 20, color: colors.text }}>{s.title}</Text>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 14, color: colors.muted }}>{String((p as any).runType ?? p.status ?? "END").toUpperCase()}</Text>
      </View>
      <Ionicons name="chevron-forward" size={22} color={colors.muted} />
    </Pressable>
  );
}

// Month / year / title for a payslip, from its period dates or month string.
function slipParts(p: Payslip) {
  const iso = p.periodStart ?? p.periodEnd;
  let d: Date | null = iso ? new Date(iso) : null;
  if ((!d || Number.isNaN(d.getTime())) && p.month) { const t = new Date(p.month); d = Number.isNaN(t.getTime()) ? null : t; }
  if (d && !Number.isNaN(d.getTime())) {
    return { abbr: MON[d.getMonth()], year: String(d.getFullYear()), title: `${MON[d.getMonth()]} ${d.getFullYear()}` };
  }
  const title = p.month ?? "Payslip";
  return { abbr: title.match(/[A-Za-z]{3}/)?.[0] ?? title.slice(0, 3), year: title.match(/\d{4}/)?.[0] ?? "", title };
}

// F-01 salary: CTC summary + recent payslips. (API has no CTC fields: GAP-08 — derived from gross.)
export default function Salary() {
  const me = useMe();
  const emp: any = me.employee ?? {};
  const load = useCallback(() => api<Payslip[] | { payslips: Payslip[] }>("/api/hr/me/payslips").then((r) => (Array.isArray(r) ? r : r.payslips ?? [])), []);
  const { data, error, loading, reload } = useLoad(load);
  const latest = data?.[0];
  // Show real payslips; if the API has none yet, fall back to the two most recent months.
  const cards = data && data.length === 0 ? [monthCard(1), monthCard(2)] : data ?? [];

  const monthly = num(emp.monthlyCtc ?? emp.ctcMonthly ?? emp.ctc ?? (latest as any)?.ctc ?? latest?.gross ?? 0);
  const annual = num(emp.annualCtc ?? emp.ctcAnnual ?? (monthly ? monthly * 12 : 0));
  const revised = ddmmyyyy(emp.ctcRevisedOn ?? emp.salaryRevisedOn ?? emp.lastRevisedOn ?? latest?.periodStart);

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />

      {/* CTC summary */}
      <View style={{ borderRadius: radius.lg, overflow: "hidden", backgroundColor: "#EFEBF8" }}>
        <View style={{ flexDirection: "row", paddingHorizontal: 20, paddingVertical: 18 }}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 21, color: colors.text }}>{ctcInr(monthly)}</Text>
            <Txt size={13} muted>Monthly CTC</Txt>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 21, color: colors.text }}>{ctcInr(annual)}</Text>
            <Txt size={13} muted>Annual CTC</Txt>
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: "#D9D2EC", marginHorizontal: 16 }} />
        <Text style={{ textAlign: "center", fontFamily: fonts.regular, fontSize: 14, color: colors.text, paddingVertical: 14 }}>Last Revised on: {revised}</Text>
      </View>

      <Text style={{ fontFamily: fonts.bold, fontSize: 20, color: colors.text, marginTop: 4 }}>Recent Payslips</Text>

      {cards.map((p) => <PayslipCard key={p.id} p={p} />)}
    </Screen>
  );
}
