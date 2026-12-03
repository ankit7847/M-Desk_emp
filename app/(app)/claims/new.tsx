import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api, ApiError, filePart } from "@/api/client";
import { pickFile, takePhoto, type Picked } from "@/lib/files";
import { todayIST } from "@/lib/format";
import { ErrorBox, Field, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const GREEN = "#27AE49";
const CREAM = "#FBF4E6";
const GROUPS = ["Expense Claim"];
const CLAIM_NAMES = ["Food Expenses", "Fuel Expenses", "Office Expenses", "Other Expense", "Travel Expense"];

function Stepper({ step }: { step: 1 | 2 }) {
  const seg = (n: 1 | 2, label: string) => {
    const active = step === n;
    return (
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: active ? colors.accent : "transparent", borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 10 }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: active ? "#1B1B1B" : colors.accent, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontFamily: fonts.bold, color: "#fff", fontSize: 12 }}>{n}</Text>
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ flex: 1, fontFamily: fonts.serif, fontStyle: "italic", fontSize: 14, color: active ? "#fff" : colors.text }}>{label}</Text>
      </View>
    );
  };
  return (
    <View style={{ flexDirection: "row", backgroundColor: "#FBF2DD", borderRadius: radius.md, padding: 4 }}>
      {seg(1, "Select Claim type")}
      {seg(2, "Enter Details")}
    </View>
  );
}

function Label({ text, required }: { text: string; required?: boolean }) {
  return (
    <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.text, marginBottom: 6 }}>
      {text}{required ? <Text style={{ color: colors.danger }}> *</Text> : null}
    </Text>
  );
}

function Dropdown({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable onPress={() => setOpen((o) => !o)} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 15 }}>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 15, color: colors.text }}>{value}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={20} color={colors.muted} />
      </Pressable>
      {open ? (
        <View style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginTop: 6, overflow: "hidden" }}>
          {options.map((o) => (
            <Pressable key={o} onPress={() => { onChange(o); setOpen(false); }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 13 }}>
              <Text style={{ fontFamily: o === value ? fonts.bold : fonts.regular, fontSize: 14, color: colors.text }}>{o}</Text>
              {o === value ? <Ionicons name="checkmark" size={16} color={colors.primary} /> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

// H-02 new claim (multipart), built as a 2-step wizard: pick the claim group, then enter details and save as draft.
export default function NewClaim() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [templateName, setTemplateName] = useState("");
  const [claimGroup, setClaimGroup] = useState("Expense Claim");
  const [claimName, setClaimName] = useState("Food Expenses");
  const [receiptDate, setReceiptDate] = useState(todayIST());
  const [receiptAmount, setReceiptAmount] = useState("");
  const [claimableAmount, setClaimableAmount] = useState("");
  const [attachment, setAttachment] = useState<Picked>(null);
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    setBusy(true); setErr(null);
    try {
      const form = new FormData();
      form.append("claimGroup", claimGroup);
      form.append("category", claimName);
      form.append("claimName", claimName);
      if (templateName) form.append("templateName", templateName);
      form.append("expenseDate", receiptDate);
      form.append("receiptDate", receiptDate);
      form.append("amount", receiptAmount || "0");
      form.append("receiptAmount", receiptAmount || "0");
      form.append("claimableAmount", claimableAmount || "0");
      form.append("description", remarks);
      form.append("remarks", remarks);
      form.append("status", "DRAFT");
      if (attachment) form.append("receipt", await filePart(attachment.uri, attachment.name, attachment.type), attachment.name);
      await api("/api/hr/claims", { method: "POST", form });
      router.replace("/(app)/claims" as any);
    } catch (e) { setErr(e instanceof ApiError ? e.message : "Could not reach the server."); }
    finally { setBusy(false); }
  }

  return (
    <Screen>
      <Stepper step={step} />

      {step === 1 ? (
        GROUPS.map((g) => (
          <Pressable key={g} onPress={() => { setClaimGroup(g); setStep(2); }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 18, paddingVertical: 18 }}>
            <Txt bold size={17}>{g}</Txt>
            <Ionicons name="chevron-forward" size={22} color={colors.muted} />
          </Pressable>
        ))
      ) : (
        <>
          {/* Scan receipt */}
          <Pressable onPress={async () => { const p = await takePhoto(); if (p) setAttachment(p); }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: 15 }}>
            <Ionicons name="scan-outline" size={20} color={colors.text} />
            <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 15, color: colors.text }}>Scan Claim Receipt</Text>
          </Pressable>

          <View>
            <Label text="Claim Template Name" />
            <Field label="" placeholder="Claim Template Name" value={templateName} onChangeText={setTemplateName} />
          </View>

          <View>
            <Label text="Claim Group Name" required />
            <Dropdown value={claimGroup} options={GROUPS} onChange={setClaimGroup} />
          </View>

          <View>
            <Label text="Claim Name" required />
            <Dropdown value={claimName} options={CLAIM_NAMES} onChange={setClaimName} />
          </View>

          <View>
            <Label text="Receipt Date" required />
            <Field label="" icon="calendar-outline" placeholder="Receipt Date" value={receiptDate} onChangeText={setReceiptDate} />
          </View>

          <View>
            <Label text="Receipt Amount" required />
            <Field label="" placeholder="0" value={receiptAmount} onChangeText={setReceiptAmount} keyboardType="decimal-pad" />
          </View>

          <View>
            <Label text="Claimable Amount" required />
            <Field label="" placeholder="0" value={claimableAmount} onChangeText={setClaimableAmount} keyboardType="decimal-pad" />
          </View>

          <View>
            <Label text="Attachment" required />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              {attachment && attachment.type.startsWith("image") ? <Image source={{ uri: attachment.uri }} style={{ width: 78, height: 78, borderRadius: radius.md }} /> : null}
              {attachment && !attachment.type.startsWith("image") ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 8 }}>
                  <Ionicons name="document-outline" size={16} color={colors.primary} />
                  <Text numberOfLines={1} style={{ maxWidth: 150, fontFamily: fonts.regular, fontSize: 12, color: colors.text }}>{attachment.name}</Text>
                </View>
              ) : null}
              <Pressable onPress={async () => { const p = await pickFile(); if (p) setAttachment(p); }} style={{ width: 78, height: 78, borderRadius: radius.md, backgroundColor: CREAM, alignItems: "center", justifyContent: "center" }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: colors.muted, alignItems: "center", justifyContent: "center" }}>
                  <Ionicons name="add" size={24} color={colors.muted} />
                </View>
              </Pressable>
              {attachment ? (
                <Pressable onPress={() => setAttachment(null)} hitSlop={8}><Ionicons name="close-circle" size={22} color={colors.danger} /></Pressable>
              ) : null}
            </View>
          </View>

          <View>
            <Label text="Remarks" required />
            <Field label="" placeholder="Remarks" value={remarks} onChangeText={setRemarks} multiline maxLength={300} />
          </View>

          <ErrorBox message={err} />

          <Pressable onPress={submit} disabled={busy} style={{ backgroundColor: busy ? "#8CCF9E" : GREEN, borderRadius: radius.md, paddingVertical: 16, alignItems: "center", marginTop: 4 }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: "#fff" }}>{busy ? "Saving…" : "Save as Draft"}</Text>
          </Pressable>
        </>
      )}
    </Screen>
  );
}
