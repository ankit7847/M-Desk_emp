import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api, ApiError } from "@/api/client";
import { pickFile, type Picked } from "@/lib/files";
import { ErrorBox, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const GREEN = "#27AE49";
const CREAM = "#FBF4E6";

function ReqField({ label, value, onChangeText, multiline }: { label: string; value: string; onChangeText: (t: string) => void; multiline?: boolean }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontFamily: fonts.regular, fontSize: 16, color: colors.text }}>{label}<Text style={{ color: colors.danger }}>*</Text></Text>
      <View style={{ backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 14, justifyContent: "center", minHeight: multiline ? 200 : 56, paddingVertical: multiline ? 14 : 0 }}>
        <TextInput value={value} onChangeText={onChangeText} multiline={multiline}
          style={{ fontFamily: fonts.regular, fontSize: 15, color: colors.text, padding: 0, textAlignVertical: multiline ? "top" : "center", minHeight: multiline ? 170 : undefined }} />
      </View>
    </View>
  );
}

// Submit a new feedback ticket.
export default function SubmitTicket() {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [description, setDesc] = useState("");
  const [attachment, setAttachment] = useState<Picked | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function send() {
    if (!subject.trim() || !description.trim()) { setErr("Please fill in subject and description."); return; }
    setBusy(true); setErr(null);
    try {
      await api("/api/hr/timesheet", { json: { subject: subject.trim(), description: description.trim(), attachmentName: attachment?.name ?? null } });
      setSubject(""); setDesc(""); setAttachment(null);
      router.replace("/(app)/tasks");
    } catch (e) { setErr(e instanceof ApiError ? e.message : "Could not submit ticket."); }
    finally { setBusy(false); }
  }

  return (
    <Screen>
      <ErrorBox message={err} />
      <ReqField label="Subject " value={subject} onChangeText={setSubject} />
      <ReqField label="Description " value={description} onChangeText={setDesc} multiline />

      <View style={{ gap: 10 }}>
        <Text style={{ fontFamily: fonts.regular, fontSize: 16, color: colors.text }}>Add Attachment(Optional)</Text>
        <Pressable onPress={async () => { const p = await pickFile(); if (p) setAttachment(p); }} style={{ width: 92, height: 92, borderRadius: radius.md, backgroundColor: CREAM, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name={attachment ? "document-text-outline" : "add-circle-outline"} size={attachment ? 30 : 36} color={colors.muted} />
        </Pressable>
        {attachment ? <Txt size={11} muted>{attachment.name}</Txt> : null}
      </View>

      <Pressable onPress={send} disabled={busy} style={{ backgroundColor: busy ? "#9FD3AC" : GREEN, borderRadius: radius.md, paddingVertical: 17, alignItems: "center", marginTop: 4 }}>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 17, color: "#fff" }}>{busy ? "Submitting…" : "Submit Feedback Ticket"}</Text>
      </Pressable>
    </Screen>
  );
}
