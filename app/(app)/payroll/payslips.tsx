import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import type { Payslip } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { fmtDate, inr } from "@/lib/format";
import { Empty, ErrorBox, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 10 }}>
      <Txt size={10} muted>{label}</Txt>
      <Txt bold size={15}>{value}</Txt>
    </View>
  );
}

// F-02 payslips and year-to-date totals; tap a month for F-03.
export default function Payslips() {
  const router = useRouter();
  const load = useCallback(() => api<Payslip[] | { payslips: Payslip[] }>("/api/hr/me/payslips").then((r) => (Array.isArray(r) ? r : r.payslips ?? [])), []);
  const { data, error, loading, reload } = useLoad(load);
  const ytdNet = (data ?? []).reduce((a, p) => a + Number(p.net ?? 0), 0);
  const ytdTds = (data ?? []).reduce((a, p) => a + Number(p.tds ?? 0), 0);
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />
      {data?.length === 0 ? <Empty text="No payslips yet" /> : null}
      {data?.length ? (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Stat label="Net (listed)" value={inr(ytdNet)} />
          <Stat label="TDS (listed)" value={inr(ytdTds)} />
        </View>
      ) : null}
      <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
        {data?.map((p, i) => (
          <Pressable key={p.id} onPress={() => router.push(`/payslip/${p.id}` as any)} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: colors.okBg, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="document-text-outline" size={18} color={colors.ok} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt bold size={13}>{p.month}</Txt>
              {p.periodStart && p.periodEnd ? <Txt size={10} muted>{fmtDate(p.periodStart)} – {fmtDate(p.periodEnd)}</Txt> : null}
            </View>
            <View style={{ alignItems: "flex-end", gap: 3 }}>
              <Txt bold size={12}>{inr(p.net)}</Txt>
              {p.status ? <View style={{ backgroundColor: colors.okBg, paddingHorizontal: 8, paddingVertical: 1, borderRadius: 999 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 9, color: colors.ok }}>{p.status === "PAID" || p.status === "PUBLISHED" ? "Paid" : p.status}</Text></View> : null}
            </View>
            <Ionicons name="chevron-forward" size={14} color={colors.muted} />
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
