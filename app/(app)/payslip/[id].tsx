import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, G } from "react-native-svg";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { api, apiRaw } from "@/api/client";
import type { Payslip } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { fmtDate } from "@/lib/format";
import { ErrorBox, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const GREEN = colors.primary;
const TRACK = colors.primaryLight; // donut remainder (was gold)
const BLUE = "#2F55C4";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const num = (v: any) => { const n = Number(v); return Number.isFinite(n) ? n : NaN; };
const money = (n: number) => `₹${(Number.isFinite(n) ? n : 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Resolve the month index + year from the payslip (period dates / month string) or the "YYYY-MM" id.
function monthOf(p: Payslip | null | undefined, id: string) {
  const iso = p?.periodStart ?? p?.periodEnd ?? (/^\d{4}-\d{2}/.test(id) ? `${id}-01` : undefined);
  let d: Date | null = iso ? new Date(iso) : null;
  if ((!d || Number.isNaN(d.getTime())) && p?.month) { const t = new Date(p.month); d = Number.isNaN(t.getTime()) ? null : t; }
  if (d && !Number.isNaN(d.getTime())) return { m: d.getMonth(), y: d.getFullYear() };
  return { m: new Date().getMonth(), y: new Date().getFullYear() };
}

function Donut({ gross, net, deductions }: { gross: number; net: number; deductions: number }) {
  const size = 220, stroke = 26;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = gross > 0 ? gross : net + deductions;
  const netFrac = total > 0 ? Math.min(1, net / total) : 1;
  return (
    <View style={{ width: size, height: size, alignSelf: "center", alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={TRACK} strokeWidth={stroke} fill="none" />
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={GREEN} strokeWidth={stroke} fill="none" strokeDasharray={`${c * netFrac} ${c}`} />
        </G>
      </Svg>
      <Text style={{ fontFamily: fonts.bold, fontSize: 26, color: "#2B2B3A" }}>₹ {total.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
      <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 16, color: colors.muted, marginTop: 2 }}>Total Gross pay</Text>
    </View>
  );
}

function SumRow({ label, value, danger, last }: { label: string; value: string; danger?: boolean; last?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 15, paddingHorizontal: 16, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border }}>
      <Txt size={15}>{label}</Txt>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: danger ? colors.danger : colors.text }}>{value}</Text>
    </View>
  );
}

function BreakdownCard({ title, total, rows }: { title: string; total: number; rows: { label: string; amount: number }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
      <Pressable onPress={() => setOpen((o) => !o)} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16 }}>
        <Txt bold size={16}>{title}</Txt>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: BLUE }}>{money(total)}</Text>
          <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={BLUE} />
        </View>
      </Pressable>
      {open ? (
        <View style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
          {rows.length ? rows.map((r, i) => (
            <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderBottomColor: colors.border }}>
              <Txt size={13} muted>{r.label}</Txt>
              <Txt size={13} bold>{money(Math.abs(r.amount))}</Txt>
            </View>
          )) : <View style={{ padding: 14 }}><Txt size={12} muted>Breakdown appears here once payroll adds it.</Txt></View>}
        </View>
      ) : null}
    </View>
  );
}

function PayslipFooter() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const item = (label: string, icon: keyof typeof Ionicons.glyphMap, to: string, active: boolean) => (
    <Pressable onPress={() => router.navigate(to as any)} style={{ flex: 1, alignItems: "center", gap: 3 }}>
      <View style={{ height: 28, justifyContent: "center" }}><Ionicons name={icon} size={22} color={active ? colors.accent : colors.text} /></View>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: active ? colors.accent : colors.text }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, paddingBottom: 10 + insets.bottom }}>
      {item("Salary", "wallet-outline", "/(app)/payroll", false)}
      {item("Payslip", "document-text-outline", "/(app)/payroll/payslips", true)}
    </View>
  );
}

// P-03 payslip summary (Payslip / TDS), P-04 PDF download + share sheet.
export default function PayslipDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => api<Payslip>(`/api/hr/payslips/${id}`), [id]);
  const { data: p, error } = useLoad(load);
  const [tab, setTab] = useState<"payslip" | "tds">("payslip");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const { m, y } = monthOf(p, id);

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
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not download the payslip."); }
    finally { setBusy(false); }
  }

  // Derive the three money figures with tolerant fallbacks.
  const gross = num(p?.gross);
  let net = p?.net != null ? num(p.net) : NaN;
  let ded = p?.deductions != null ? num(p.deductions) : NaN;
  if (Number.isNaN(net) && !Number.isNaN(ded)) net = gross - ded;
  if (Number.isNaN(ded) && !Number.isNaN(net)) ded = gross - net;
  if (Number.isNaN(net)) net = Number.isFinite(gross) ? gross : 0;
  if (Number.isNaN(ded)) ded = Number.isFinite(gross) ? Math.max(0, gross - net) : 0;
  const grossVal = Number.isFinite(gross) ? gross : net + ded;

  const pd: any = p ?? {};
  const workingDays = pd.daysInMonth ?? pd.workingDays;
  const actualDays = pd.paidDays ?? pd.actualWorkingDays;
  const lopDays = pd.lopDays ?? (workingDays != null && actualDays != null ? workingDays - actualDays : undefined);
  const lopAmount = pd.lopAmount;
  const payDate = pd.payDate ?? pd.paidOn ?? pd.paymentDate;
  const deductionRows: { label: string; amount: number }[] = Array.isArray(pd.adjustments) && pd.adjustments.length
    ? pd.adjustments.map((a: any) => ({ label: a.label, amount: a.amount }))
    : (pd.tds != null ? [{ label: "TDS", amount: num(pd.tds) }] : []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: `Payslip Summary - ${MONTHS[m]},${y}` }} />
      <Screen>
          <ErrorBox message={error ?? err} />

          {/* Payslip / TDS toggle */}
          <View style={{ flexDirection: "row", backgroundColor: "#FBF2DD", borderRadius: radius.md, padding: 4 }}>
            {(["payslip", "tds"] as const).map((t) => {
              const on = tab === t;
              return (
                <Pressable key={t} onPress={() => setTab(t)} style={{ flex: 1, backgroundColor: on ? colors.accent : "transparent", borderRadius: radius.sm, paddingVertical: 11, alignItems: "center" }}>
                  <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: on ? "#fff" : colors.text }}>{t === "payslip" ? "Payslip" : "TDS"}</Text>
                </Pressable>
              );
            })}
          </View>

          {!p && !error ? <Loading /> : null}

          {tab === "payslip" && p ? (
            <>
              <Text style={{ fontFamily: fonts.regular, fontSize: 18, color: colors.muted, textAlign: "center" }}>
                You have earned gross pay of <Text style={{ fontFamily: fonts.bold, color: colors.text }}>{FULL[m]}</Text> month
              </Text>

              <Donut gross={grossVal} net={net} deductions={ded} />

              <View style={{ flexDirection: "row", justifyContent: "center", gap: 28 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: GREEN }} />
                  <View>
                    <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: "#2B2B3A" }}>{money(net)}</Text>
                    <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 13, color: colors.muted }}>Monthly Take-Home</Text>
                  </View>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: TRACK, borderWidth: 1, borderColor: colors.border }} />
                  <View>
                    <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: "#2B2B3A" }}>{money(ded)}</Text>
                    <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 13, color: colors.muted }}>Deductions</Text>
                  </View>
                </View>
              </View>

              <Pressable onPress={pdf} disabled={busy} style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: 16 }}>
                <Ionicons name="download-outline" size={20} color={colors.text} />
                <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: colors.text }}>{busy ? "Downloading…" : "Download Payslip"}</Text>
              </Pressable>

              <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
                <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 }}><Txt bold size={17}>Payslip Summary</Txt></View>
                <SumRow label="Pay Date" value={payDate ? fmtDate(payDate) : "—"} />
                <SumRow label="Working Days" value={workingDays != null ? String(workingDays) : "—"} />
                <SumRow label="Actual working Days" value={actualDays != null ? String(actualDays) : "—"} />
                <SumRow label="LOP Days" value={lopDays != null ? String(lopDays) : "0"} danger={!!lopDays} />
                <SumRow label="LOP Amount" value={lopAmount != null ? Number(lopAmount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "0.00"} danger={!!lopAmount} />
                <SumRow label="Late & Early" value={String(pd.lateEarly ?? 0)} />
                <SumRow label="Lateness Amount" value={Number(pd.latenessAmount ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} last />
              </View>

              <BreakdownCard title="Earnings" total={grossVal} rows={p.earnings ?? []} />
              <BreakdownCard title="Deduction" total={ded} rows={deductionRows} />

              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#D9EDE4", borderRadius: radius.md, paddingVertical: 16, paddingHorizontal: 16 }}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: GREEN }}>Total Net Pay</Text>
                <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: GREEN }}>{money(net)}</Text>
              </View>

              <Text style={{ textAlign: "center", fontFamily: fonts.regular, fontSize: 14, color: colors.muted }}>This is a system generated payslip</Text>
            </>
          ) : null}

          {tab === "tds" && p ? (
            <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
              <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 }}><Txt bold size={17}>Tax Deducted at Source</Txt></View>
              <SumRow label={`TDS · ${FULL[m]} ${y}`} value={money(num(pd.tds) || 0)} danger={!!num(pd.tds)} />
              <SumRow label="Gross pay" value={money(grossVal)} />
              <SumRow label="Taxable income (FY)" value={pd.taxableIncome != null ? money(num(pd.taxableIncome)) : "—"} last />
            </View>
          ) : null}
      </Screen>
      <PayslipFooter />
    </View>
  );
}
