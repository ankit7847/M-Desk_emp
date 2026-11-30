import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api, ApiError } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { fmtDate } from "@/lib/format";
import { Button, ErrorBox, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

// J-05 read and acknowledge. Body text comes with the policy; acknowledge needs the tick and can't be undone.
// TODO(api): PDF download via /api/documents/{documentId}/download once the file-save flow is wired here.
export default function PolicyDetail() {
  const { id, assignment, ack } = useLocalSearchParams<{ id: string; assignment?: string; ack?: string }>();
  const router = useRouter();
  const load = useCallback(async () => {
    // The assigned-policies list already carries the full policy (body, version); fall back to the detail endpoint.
    try {
      const l = await api<any>("/api/hr/me/policies");
      const hit = (l?.policies ?? []).find((r: any) => String(r.policy?.id ?? r.id) === String(id));
      if (hit?.policy) return hit.policy;
    } catch {}
    return api<any>(`/api/policies/${id}`);
  }, [id]);
  const { data, error } = useLoad(load);
  const [ticked, setTicked] = useState(false);
  const [done, setDone] = useState(!!ack);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const p = data?.policy ?? data;

  async function acknowledge() {
    setBusy(true); setErr(null);
    try { await api(`/api/hr/policy-assignments/${assignment}/acknowledge`, { method: "POST", json: {} }); setDone(true); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not reach the server."); }
    finally { setBusy(false); }
  }

  return (
    <Screen>
      <ErrorBox message={error ?? err} />
      {!p && !error ? <Loading /> : null}
      {p ? (
        <>
          <Txt size={11} muted>{[p.category, p.version ? String(p.version).replace(/^v?/, "v") : null, p.publishedAt ? `published ${fmtDate(p.publishedAt)}` : null].filter(Boolean).join(" · ")}</Txt>
          <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.text }}>{p.title}</Text>
          <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14 }}>
            <Txt size={13} style={{ lineHeight: 20 }}>{p.body ?? p.content ?? p.summary ?? "Open the PDF version for the full text."}</Txt>
          </View>
          {done ? (
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center", backgroundColor: colors.okBg, padding: 12, borderRadius: radius.md }}>
              <Ionicons name="checkmark-circle" size={18} color={colors.ok} />
              <Txt size={12} bold color={colors.ok}>You have acknowledged this policy</Txt>
            </View>
          ) : (
            <>
              <Pressable onPress={() => setTicked(!ticked)} style={{ flexDirection: "row", gap: 10, alignItems: "center", backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12 }}>
                <Ionicons name={ticked ? "checkbox" : "square-outline"} size={22} color={ticked ? colors.ok : colors.muted} />
                <Txt size={12} style={{ flex: 1 }}>I have read and understood {p.title}{p.version ? ` v${String(p.version).replace(/^v/i, "")}` : ""} and agree to follow it.</Txt>
              </Pressable>
              <Button title="Acknowledge" icon="checkmark-circle-outline" onPress={acknowledge} loading={busy} disabled={!ticked || !assignment} />
              <Txt size={10} muted style={{ textAlign: "center" }}>Your name and time are recorded.</Txt>
            </>
          )}
          {done ? <Button title="Back to policies" variant="outline" onPress={() => router.replace("/(app)/policies" as any)} /> : null}
        </>
      ) : null}
    </Screen>
  );
}
