import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { api, ApiError, filePart } from "@/api/client";
import { useMe } from "@/auth/session";
import { todayIST } from "@/lib/format";
import { Button, Card, ErrorBox, Field, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const RED = "#E0556B";
const BLUE = "#3E6FD1";
type Portion = "FULL" | "FIRST" | "SECOND";
const OPTIONS: { portion: Portion; suffix: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { portion: "FULL", suffix: "", icon: "sunny-outline" },
  { portion: "FIRST", suffix: " (FIRST HALF)", icon: "partly-sunny-outline" },
  { portion: "SECOND", suffix: " (SECOND HALF)", icon: "moon-outline" },
];

function Stepper({ step }: { step: 1 | 2 }) {
  const seg = (active: boolean, badge: React.ReactNode, label: string) => (
    <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 12, backgroundColor: active ? colors.accent : "transparent" }}>
      {badge}
      <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 16, color: active ? "#1B1B1B" : colors.muted }}>{label}</Text>
    </View>
  );
  const dot = (filled: boolean, content: React.ReactNode) => (
    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: filled ? "#fff" : colors.accent, alignItems: "center", justifyContent: "center" }}>{content}</View>
  );
  return (
    <View style={{ flexDirection: "row", backgroundColor: "#EFEFE9", borderRadius: radius.md, overflow: "hidden" }}>
      {seg(step === 1, dot(step === 1, step > 1 ? <Ionicons name="checkmark" size={14} color={colors.accent} /> : <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: "#1B1B1B" }}>1</Text>), "Select Leave")}
      <Ionicons name="caret-forward" size={18} color={step >= 2 ? colors.accent : "#D7D8D2"} style={{ alignSelf: "center", marginHorizontal: -2 }} />
      {seg(step === 2, dot(step === 2, <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: step === 2 ? colors.accent : "#1B1B1B" }}>2</Text>), "Enter Details")}
    </View>
  );
}

type Attachment = { uri: string; name: string; type: string };

// D-02 choose type, D-03 details, D-04 sent. TODO(api): confirm the preview/attachment field names.
export default function Apply() {
  const me = useMe();
  const router = useRouter();
  const allRows = me.leaveBalance?.rows ?? [];
  const labelOf = (r: any) => String(r?.label ?? r?.leaveType ?? r?.type ?? "");
  const WANT = [
    { re: /earn|eared|annual|privilege|^pl$|^el$/i, label: "Earned Leave", allowance: 0 },
    { re: /sick|medical|^sl$/i, label: "Sick Leave", allowance: 0 },
    { re: /casual|causal|^cl$/i, label: "Casual Leave", allowance: 0 },
  ];
  const rows = WANT.map((w) => allRows.find((r) => w.re.test(labelOf(r))) ?? { label: w.label, leaveType: w.label, allowance: w.allowance, used: 0, pending: 0, remaining: w.allowance });
  const typeOf = (r: (typeof rows)[number]) => String(r.leaveType ?? r.type ?? r.label);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [open, setOpen] = useState<string | null>(null);
  const [entOpen, setEntOpen] = useState(false);
  const [leaveType, setLeaveType] = useState(rows[0] ? typeOf(rows[0]) : "");
  const [portion, setPortion] = useState<Portion>("FULL");
  const [startDate, setStart] = useState("");
  const [endDate, setEnd] = useState("");
  const [reason, setReason] = useState("");
  const [file, setFile] = useState<Attachment | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const halfDay = portion !== "FULL";

  function choose(t: string, p: Portion) {
    setLeaveType(t);
    setPortion(p);
    setStep(2);
    setErr(null);
  }

  async function pickFile() {
    try {
      const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (!res.canceled && res.assets?.[0]) {
        const a = res.assets[0];
        setFile({ uri: a.uri, name: a.name ?? "attachment", type: a.mimeType ?? "application/octet-stream" });
      }
    } catch {
      setErr("Could not open the file picker.");
    }
  }

  async function submit() {
    setBusy(true); setErr(null);
    try {
      const start = startDate || todayIST();
      const end = halfDay ? start : endDate || start;
      if (file) {
        const fd = new FormData();
        fd.append("leaveType", leaveType);
        fd.append("startDate", start);
        fd.append("endDate", end);
        fd.append("halfDay", String(halfDay));
        if (halfDay) fd.append("halfSession", portion);
        fd.append("reason", reason);
        fd.append("attachment", (await filePart(file.uri, file.name, file.type)) as any, file.name);
        await api("/api/hr/leave", { form: fd });
      } else {
        await api("/api/hr/leave", { json: { leaveType, startDate: start, endDate: end, halfDay, reason, ...(halfDay ? { halfSession: portion } : {}) } });
      }
      setStep(3);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  if (step === 3) {
    return (
      <Screen>
        <View style={{ alignItems: "center", gap: 8, marginTop: 20 }}>
          <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: colors.okBg, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="checkmark-circle-outline" size={30} color={colors.ok} />
          </View>
          <Txt bold size={16}>Leave request sent</Txt>
          <Txt size={11} muted>{leaveType}{portion !== "FULL" ? ` · ${portion === "FIRST" ? "first half" : "second half"}` : ""} · {startDate || todayIST()}{!halfDay && endDate && endDate !== startDate ? ` – ${endDate}` : ""}</Txt>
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
        <Button title="Back to summary" variant="outline" onPress={() => { setStep(1); setFile(null); setReason(""); setPortion("FULL"); router.replace("/(app)/leave" as any); }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stepper step={step} />

      {step === 1 ? (
        <View>
          {rows.map((r, i) => {
            const t = typeOf(r);
            const isOpen = open === t;
            return (
              <View key={i}>
                <Pressable onPress={() => setOpen(isOpen ? null : t)} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 20, borderBottomWidth: isOpen ? 0 : 1, borderBottomColor: colors.border }}>
                  <Txt bold size={16}>{t}</Txt>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: RED }}>Balance: {r.remaining.toFixed(1)}</Text>
                    <Pressable onPress={() => setOpen(isOpen ? null : t)} hitSlop={14} style={{ padding: 2 }}>
                      <Ionicons name={isOpen ? "chevron-up" : "chevron-down"} size={20} color={colors.text} />
                    </Pressable>
                  </View>
                </Pressable>
                {isOpen ? (
                  <View style={{ backgroundColor: "#F6F6F1", borderRadius: radius.md, padding: 8, gap: 8, marginBottom: 12 }}>
                    {OPTIONS.map((o) => (
                      <Pressable key={o.portion} onPress={() => choose(t, o.portion)} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.card, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, paddingVertical: 16, paddingHorizontal: 14 }}>
                        <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: BLUE, letterSpacing: 0.3 }}>{t.toUpperCase()}{o.suffix}</Text>
                        <Ionicons name={o.icon} size={18} color={colors.accent} />
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : (
        <>
          <View style={{ gap: 6 }}>
            <Txt size={14}>Leave Entitlement</Txt>
            <Pressable onPress={() => setEntOpen((v) => !v)} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: entOpen ? colors.primary : colors.border, padding: 14 }}>
              <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 16, color: colors.text }}>{leaveType}{portion !== "FULL" ? ` (${portion === "FIRST" ? "First Half" : "Second Half"})` : ""}</Text>
              <Ionicons name={entOpen ? "chevron-up" : "chevron-down"} size={18} color={colors.muted} />
            </Pressable>
            {entOpen ? (
              <View style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: "hidden" }}>
                {rows.map((r, i) => {
                  const t = typeOf(r);
                  const sel = t === leaveType;
                  return (
                    <Pressable key={i} onPress={() => { setLeaveType(t); setEntOpen(false); }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, paddingHorizontal: 14, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border, backgroundColor: sel ? colors.okBg : colors.card }}>
                      <Text style={{ fontFamily: sel ? fonts.bold : fonts.regular, fontSize: 14, color: colors.text }}>{t}</Text>
                      {sel ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: RED }}>Balance: {r.remaining.toFixed(1)}</Text>}
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>

          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}><Field label="From Date" icon="calendar-outline" placeholder="Start date" value={startDate} onChangeText={setStart} /></View>
            {!halfDay ? <View style={{ flex: 1 }}><Field label="To Date" icon="calendar-outline" placeholder="End date" value={endDate} onChangeText={setEnd} /></View> : null}
          </View>

          <Field label="Remarks *" value={reason} onChangeText={setReason} multiline placeholder="Remarks" />

          <View style={{ gap: 8 }}>
            <Txt size={14}>Attachment</Txt>
            {file ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12 }}>
                <Ionicons name="document-attach-outline" size={18} color={colors.primary} />
                <Text numberOfLines={1} style={{ flex: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.text }}>{file.name}</Text>
                <Pressable onPress={() => setFile(null)} hitSlop={8}><Ionicons name="close-circle" size={18} color={colors.muted} /></Pressable>
              </View>
            ) : (
              <Pressable onPress={pickFile} style={{ width: 84, height: 84, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="add-circle-outline" size={30} color={colors.muted} />
              </Pressable>
            )}
          </View>

          <ErrorBox message={err} />
          <Button title="APPLY" onPress={submit} loading={busy} disabled={reason.trim().length < 3} />
          <Button title="Back" variant="outline" onPress={() => setStep(1)} />
        </>
      )}
    </Screen>
  );
}
