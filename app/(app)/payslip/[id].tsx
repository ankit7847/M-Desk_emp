import { useCallback, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { api, apiRaw } from "@/api/client";
import type { Payslip } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { inr } from "@/lib/format";
import { Text, View } from "react-native";
import { Button, ErrorBox, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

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
          <View style={{ backgroundColor: colors.primary, borderRadius: radius.lg, padding: 16, gap: 4 }}>
            <Text style={{ color: "#BFD9CB", fontFamily: fonts.regular, fontSize: 11 }}>Net pay · {p.month}</Text>
            <Text style={{ color: "#fff", fontFamily: fonts.bold, fontSize: 26 }}>{inr(p.net)}</Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: "#BFD9CB", fontFamily: fonts.regular, fontSize: 10 }}>Gross {inr(p.gross)}</Text>
              <Text style={{ color: "#BFD9CB", fontFamily: fonts.regular, fontSize: 10 }}>Deductions {inr(p.deductions)}</Text>
            </View>
          </View>
          <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
            {(p.earnings ?? []).map((e, i) => (
              <View key={`e${i}`} style={{ flexDirection: "row", justifyContent: "space-between", padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                <Txt size={12} muted>{e.label}</Txt><Txt size={12} bold>{inr(e.amount)}</Txt>
              </View>
            ))}
            {(p.adjustments ?? []).map((a, i) => (
              <View key={`a${i}`} style={{ flexDirection: "row", justifyContent: "space-between", padding: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                <Txt size={12} muted>{a.label}</Txt><Txt size={12} bold color={a.amount < 0 ? colors.danger : colors.text}>{a.amount < 0 ? "−" : ""}{inr(Math.abs(a.amount))}</Txt>
              </View>
            ))}
            <View style={{ flexDirection: "row", justifyContent: "space-between", padding: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
              <Txt size={12} muted>TDS</Txt><Txt size={12} bold color={colors.danger}>−{inr(p.tds)}</Txt>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", padding: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
              <Txt size={12} muted>Paid days</Txt><Txt size={12} bold>{p.paidDays ?? "—"} / {p.daysInMonth ?? "—"}</Txt>
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}><Button title="Download" icon="download-outline" onPress={pdf} loading={busy} /></View>
            <View style={{ flex: 1 }}><Button title="Share" icon="share-outline" variant="outline" onPress={pdf} disabled={busy} /></View>
          </View>
        </>
      ) : null}
    </Screen>
  );
}
