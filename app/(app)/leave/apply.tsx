import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api, ApiError } from "@/api/client";
import { useMe } from "@/auth/session";
import { todayIST } from "@/lib/format";
import { Button, Card, ErrorBox, Field, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

function Step({ n, label, on, done }: { n: number; label: string; on?: boolean; done?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: on || done ? colors.primary : "#E3E6DF", alignItems: "center", justifyContent: "center" }}>
        {done ? <Ionicons name="checkmark" size={12} color="#fff" /> : <Text style={{ color: on ? "#fff" : colors.muted, fontFamily: fonts.bold, fontSize: 10 }}>{n}</Text>}
      </View>
      <Txt size={11} bold={on}>{label}</Txt>
    </View>
  );
}

// D-02 choose type, D-03 details, D-04 sent. TODO(api): confirm the preview flag name.
export default function Apply() {
  const me = useMe();
  const router = useRouter();
  const rows = me.leaveBalance?.rows ?? [];
  const typeOf = (r: (typeof rows)[number]) => String(r.leaveType ?? r.type ?? r.label);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [leaveType, setLeaveType] = useState(rows[0] ? typeOf(rows[0]) : "");
  const [halfDay, setHalf] = useState(false);
  const [startDate, setStart] = useState(todayIST());
  const [endDate, setEnd] = useState(todayIST());
  const [reason, setReason] = useState("");
  const [preview, setPreview] = useState<{ days?: number; message?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const body = { leaveType, startDate, endDate: halfDay ? startDate : endDate, halfDay, reason };
  const left = rows.find((r) => typeOf(r) === leaveType)?.remaining;

  async function check() {
    setBusy(true); setErr(null);
    try { setPreview(await api("/api/hr/leave", { json: { ...body, preview: true } })); }
    catch (e) { setPreview(null); setErr(e instanceof ApiError ? e.message : "Could not reach the server."); }
    finally { setBusy(false); }
  }
  async function submit() {
    setBusy(true); setErr(null);
    try { await api("/api/hr/leave", { json: body }); setStep(3); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not reach the server."); }
    finally { setBusy(false); }
  }

  if (step === 3) {
    return (
      <Screen>
        <View style={{ alignItems: "center", gap: 8, marginTop: 20 }}>
          <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: colors.okBg, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="checkmark-circle-outline" size={30} color={colors.ok} />
          </View>
          <Txt bold size={16}>Leave request sent</Txt>
          <Txt size={11} muted>{leaveType} · {startDate}{endDate !== startDate && !halfDay ? ` – ${endDate}` : ""}{preview?.days ? ` · ${preview.days} days` : ""}</Txt>
        </View>
        <Card>
          {[["Sent by you", "just now", "done"], [`Reporting manager${me.employee?.manager?.name ? ` · ${me.employee.manager.name}` : ""}`, "waiting", "wait"], ["HR records it", "then the balance updates", "todo"]].map(([t, s, k]) => (
            <View key={t} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 }}>
              <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: k === "done" ? colors.ok : k === "wait" ? "#E07B12" : colors.border, backgroundColor: k === "done" ? colors.ok : "#fff", alignItems: "center", justifyContent: "center" }}>
                {k === "done" ? <Ionicons name="checkmark" size={10} color="#fff" /> : null}
              </View>
              <View><Txt size={12} bold>{t}</Txt><Txt size={10} muted>{s}</Txt></View>
            </View>
          ))}
        </Card>
        <Button title="Back to summary" variant="outline" onPress={() => { setStep(1); setPreview(null); setReason(""); router.replace("/(app)/leave" as any); }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Step n={1} label="Select leave" on={step === 1} done={step === 2} />
        <View style={{ flex: 1, height: 2, backgroundColor: step === 2 ? colors.primary : "#E3E6DF" }} />
        <Step n={2} label="Enter details" on={step === 2} />
      </View>

      {step === 1 ? (
        <>
          <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: "hidden" }}>
            {rows.map((r, i) => {
              const t = typeOf(r);
              const sel = t === leaveType;
              return (
                <Pressable key={i} onPress={() => setLeaveType(t)} style={{ padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border, backgroundColor: sel ? "#F4FAF6" : "#fff", gap: 8 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Txt bold size={13}>{t}</Txt>
                    <Txt size={11} bold color={colors.ok}>Left: {r.remaining}</Txt>
                  </View>
                  {sel ? (
                    <View style={{ gap: 6 }}>
                      {[[true, "Half day (one date)"], [false, "Full day(s)"]].map(([h, label]) => (
                        <Pressable key={String(h)} onPress={() => setHalf(h as boolean)} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 10, borderRadius: radius.md, borderWidth: 1, borderColor: halfDay === h ? colors.primary : colors.border, backgroundColor: halfDay === h ? colors.okBg : "#fff" }}>
                          <Ionicons name={halfDay === h ? "radio-button-on" : "radio-button-off"} size={18} color={halfDay === h ? colors.primary : colors.muted} />
                          <Txt size={12} bold>{label as string}</Txt>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
          <Button title="Next" onPress={() => setStep(2)} disabled={!leaveType} />
        </>
      ) : (
        <>
          <Field label="Leave type" icon="calendar-outline" value={`${leaveType} · ${halfDay ? "half day" : "full day"}`} editable={false} />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}><Field label="From *" value={startDate} onChangeText={(v) => { setStart(v); setPreview(null); }} /></View>
            {!halfDay ? <View style={{ flex: 1 }}><Field label="To *" value={endDate} onChangeText={(v) => { setEnd(v); setPreview(null); }} /></View> : null}
          </View>
          <Field label="Reason" value={reason} onChangeText={setReason} multiline placeholder="Why do you need this leave?" />
          <ErrorBox message={err} />
          {preview ? (
            <View style={{ flexDirection: "row", justifyContent: "space-between", backgroundColor: colors.okBg, padding: 12, borderRadius: radius.md }}>
              <Txt size={11}>{preview.days ?? "?"} days{me.employee?.manager?.name ? ` · to ${me.employee.manager.name}` : ""}</Txt>
              {left != null ? <Txt size={11} bold color={colors.ok}>{left} left</Txt> : null}
            </View>
          ) : null}
          {preview ? <Button title="Apply" icon="paper-plane-outline" onPress={submit} loading={busy} /> : <Button title="Check days" onPress={check} loading={busy} disabled={reason.trim().length < 3} />}
          <Button title="Back" variant="outline" onPress={() => setStep(1)} />
        </>
      )}
    </Screen>
  );
}
