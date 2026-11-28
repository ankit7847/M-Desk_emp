import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api, ApiError } from "@/api/client";
import { downloadAndShare } from "@/lib/files";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { fmtDate, inr } from "@/lib/format";
import { Button, Card, ErrorBox, Loading, Screen, Txt } from "@/ui";
import { colors, fonts } from "@/ui/theme";

function Step({ done, wait, title, sub }: { done?: boolean; wait?: boolean; title: string; sub?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 }}>
      <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: done ? colors.ok : wait ? "#E07B12" : colors.border, backgroundColor: done ? colors.ok : "#fff", alignItems: "center", justifyContent: "center" }}>
        {done ? <Ionicons name="checkmark" size={10} color="#fff" /> : null}
      </View>
      <View><Txt size={12} bold>{title}</Txt>{sub ? <Txt size={10} muted>{sub}</Txt> : null}</View>
    </View>
  );
}

// H-03 claim detail: timeline from status and dates; cancel while PENDING; receipt opens through the receipt endpoint.
export default function ClaimDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const load = useCallback(() => api<any>("/api/hr/claims").then((d) => listOf(d, "mine", "claims", "rows").find((c: any) => String(c.id) === String(id))), [id]);
  const { data: c, error, reload } = useLoad(load);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function cancel() {
    setBusy(true); setErr(null);
    try { await api(`/api/hr/claims/${id}`, { json: { action: "CANCEL" } }); reload(); router.back(); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not cancel."); }
    finally { setBusy(false); }
  }
  async function receipt() {
    setBusy(true); setErr(null);
    try { await downloadAndShare(`/api/hr/claims/${id}/receipt`, `receipt-${c?.reference ?? id}.jpg`); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not open the receipt."); }
    finally { setBusy(false); }
  }

  const decided = c && c.status !== "PENDING";
  return (
    <Screen>
      <ErrorBox message={error ?? err} />
      {!c && !error ? <Loading /> : null}
      {c ? (
        <>
          <Txt size={11} muted>{c.reference} · {c.category}</Txt>
          <Card>
            <Txt size={10} muted>Amount claimed</Txt>
            <Text style={{ fontFamily: fonts.bold, fontSize: 22, color: colors.text }}>{inr(c.amount)}</Text>
            {c.overLimit ? <Txt size={10} bold color={colors.warn}>Over category limit</Txt> : null}
            {c.description ? <Txt size={12} muted>{c.description}</Txt> : null}
          </Card>
          <Card>
            <Step done title="Submitted by you" sub={c.createdAt ? fmtDate(c.createdAt) : undefined} />
            <Step done={decided} wait={!decided} title="HR approval" sub={decided ? (c.decisionNote ?? c.status) : "waiting"} />
            <Step done={c.status === "PAID"} title="Paid" sub={c.paidAt ? fmtDate(c.paidAt) : "HR marks it paid"} />
          </Card>
          <Button title="View receipt" icon="image-outline" variant="outline" onPress={receipt} disabled={busy} />
          {c.status === "PENDING" ? <Button title="Cancel claim" icon="close" variant="danger" onPress={cancel} loading={busy} /> : null}
        </>
      ) : null}
    </Screen>
  );
}
