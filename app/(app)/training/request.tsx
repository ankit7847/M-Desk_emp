import { useCallback, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { api, ApiError } from "@/api/client";
import { pickFile, type Picked } from "@/lib/files";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { fmtDate, todayIST } from "@/lib/format";
import { Card, Chip, ErrorBox, Loading, Screen, Txt } from "@/ui";
import { CalendarModal, ClockPicker, dmy } from "@/ui/pickers";
import { colors, fonts, radius } from "@/ui/theme";

const GREEN = "#27AE49";
const CREAM = "#FBF4E6";
const pad = (n: number) => String(n).padStart(2, "0");

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.text }}>{label}{required ? <Text style={{ color: colors.danger }}> *</Text> : null}</Text>;
}

function ReqField({ label, required, value, onChangeText, placeholder, multiline, keyboardType }: { label: string; required?: boolean; value: string; onChangeText: (t: string) => void; placeholder?: string; multiline?: boolean; keyboardType?: "default" | "numeric" }) {
  return (
    <View style={{ gap: 6 }}>
      <FieldLabel label={label} required={required} />
      <View style={{ backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 14, justifyContent: "center", minHeight: multiline ? 84 : 52, paddingVertical: multiline ? 12 : 0 }}>
        <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#9A9A8E" multiline={multiline} keyboardType={keyboardType}
          style={{ fontFamily: fonts.regular, fontSize: 15, color: colors.text, padding: 0, textAlignVertical: multiline ? "top" : "center", minHeight: multiline ? 60 : undefined }} />
      </View>
    </View>
  );
}

function TapField({ label, required, value, onPress, flex }: { label: string; required?: boolean; value: string; onPress: () => void; flex?: number }) {
  return (
    <View style={{ flex, gap: 6 }}>
      <FieldLabel label={label} required={required} />
      <Pressable onPress={onPress} style={{ backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 14, height: 52, justifyContent: "center" }}>
        <Text style={{ fontFamily: fonts.regular, fontSize: 15, color: colors.text }}>{value}</Text>
      </Pressable>
    </View>
  );
}

// Request a training course + view existing requests, as two collapsible sections.
export default function TrainingRequest() {
  const load = useCallback(() => api<any>("/api/hr/training/requests?mine=true"), []);
  const { data, loading, reload } = useLoad(load);
  const requests = listOf(data, "requests", "items", "rows");

  const [open, setOpen] = useState<"form" | "list" | null>(null);

  const today = todayIST();
  const now = new Date();
  const [courseName, setCourseName] = useState("");
  const [institution, setInstitution] = useState("");
  const [certificate, setCertificate] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [startTime, setStartTime] = useState(`${pad(now.getHours())}:${pad(now.getMinutes())}`);
  const [endTime, setEndTime] = useState(`${pad((now.getHours() + 1) % 24)}:${pad(now.getMinutes())}`);
  const [location, setLocation] = useState("");
  const [fees, setFees] = useState("");
  const [remarks, setRemarks] = useState("");
  const [justification, setJustification] = useState("");
  const [url, setUrl] = useState("");
  const [attachment, setAttachment] = useState<Picked | null>(null);

  const [datePicker, setDatePicker] = useState<"start" | "end" | null>(null);
  const [timePicker, setTimePicker] = useState<"start" | "end" | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggle = (k: "form" | "list") => setOpen((o) => (o === k ? null : k));

  async function submit() {
    if (!courseName.trim()) { setErr("Please enter the course name."); return; }
    if (!institution.trim()) { setErr("Please enter the institution name."); return; }
    setBusy(true); setErr(null);
    try {
      await api("/api/hr/training/requests", {
        json: {
          courseName: courseName.trim(), institution: institution.trim(), certificate: certificate.trim(),
          startDate, endDate, startTime, endTime, location: location.trim(),
          fees: fees.trim(), remarks: remarks.trim(), justification: justification.trim(), url: url.trim(),
          attachmentName: attachment?.name ?? null,
        },
      });
      setCourseName(""); setInstitution(""); setCertificate(""); setLocation(""); setFees("");
      setRemarks(""); setJustification(""); setUrl(""); setAttachment(null);
      setOpen("list"); reload();
    } catch (e) { setErr(e instanceof ApiError ? e.message : "Could not submit request."); }
    finally { setBusy(false); }
  }

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Stack.Screen options={{ title: open === "list" ? "Request Training List" : "Request Training" }} />
      <ErrorBox message={err} />

      {/* Request Training */}
      <Pressable onPress={() => toggle("form")} style={{ backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 18, paddingVertical: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: colors.text }}>Request Training</Text>
        <Ionicons name={open === "form" ? "chevron-up" : "chevron-down"} size={20} color={colors.muted} />
      </Pressable>
      {open === "form" ? (
        <View style={{ gap: 16, paddingTop: 2 }}>
          <ReqField label="Course Name" required value={courseName} onChangeText={setCourseName} placeholder="Course Name" />
          <ReqField label="Institution" required value={institution} onChangeText={setInstitution} placeholder="Enter Institution Name" />
          <ReqField label="Certificate and Qualification" required value={certificate} onChangeText={setCertificate} placeholder="Enter Certificate and Qualification" />
          <View style={{ flexDirection: "row", gap: 14 }}>
            <TapField flex={1} label="Start Date" required value={dmy(startDate)} onPress={() => setDatePicker("start")} />
            <TapField flex={1} label="End Date" required value={dmy(endDate)} onPress={() => setDatePicker("end")} />
          </View>
          <View style={{ flexDirection: "row", gap: 14 }}>
            <TapField flex={1} label="Start Time" required value={startTime} onPress={() => setTimePicker("start")} />
            <TapField flex={1} label="End Time" required value={endTime} onPress={() => setTimePicker("end")} />
          </View>
          <ReqField label="Training Location" required value={location} onChangeText={setLocation} placeholder="Training Location" />
          <ReqField label="Course Fees" required value={fees} onChangeText={setFees} placeholder="Enter Course Fees" keyboardType="numeric" />
          <ReqField label="Grant / Subsidy Details or Other Remarks" value={remarks} onChangeText={setRemarks} placeholder="Enter Grant / Subsidy Details or Other Remarks" multiline />
          <ReqField label="Justification" value={justification} onChangeText={setJustification} placeholder="Enter Justification" multiline />
          <ReqField label="URL" value={url} onChangeText={setUrl} placeholder="Enter URL" />

          <View style={{ gap: 8 }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.text }}>Upload Attachment (optional)</Text>
            <Pressable onPress={async () => { const p = await pickFile(); if (p) setAttachment(p); }} style={{ width: 92, height: 92, borderRadius: radius.md, backgroundColor: CREAM, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name={attachment ? "document-text-outline" : "add"} size={attachment ? 30 : 34} color={attachment ? colors.primary : colors.muted} />
            </Pressable>
            {attachment ? <Txt size={11} muted>{attachment.name}</Txt> : null}
          </View>

          <Pressable onPress={submit} disabled={busy} style={{ backgroundColor: busy ? "#9FD3AC" : GREEN, borderRadius: radius.md, paddingVertical: 16, alignItems: "center", marginTop: 2 }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: "#fff" }}>{busy ? "Submitting…" : "Submit Request"}</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Request Training List */}
      <Pressable onPress={() => toggle("list")} style={{ backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 18, paddingVertical: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: colors.text }}>Request Training List</Text>
        <Ionicons name={open === "list" ? "chevron-up" : "chevron-down"} size={20} color={colors.muted} />
      </Pressable>
      {open === "list" ? (
        <View style={{ gap: 12 }}>
          {loading && !data ? <Loading /> : null}
          {!loading && requests.length === 0 ? (
            <View style={{ paddingVertical: 150, alignItems: "center" }}>
              <Txt size={18} muted>No training found.</Txt>
            </View>
          ) : null}
          {requests.map((r: any, i: number) => (
            <Card key={r.id ?? i}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Txt bold size={13}>{r.courseName ?? r.topic ?? r.title ?? "Training"}</Txt>
                <Chip label={String(r.status ?? "PENDING").replace("_", " ").toLowerCase()} tone={r.status === "APPROVED" ? "ok" : r.status === "REJECTED" ? "danger" : "warn"} />
              </View>
              {r.institution ? <Txt size={11} muted>{r.institution}</Txt> : null}
              {r.createdAt ? <Txt size={11} muted>Requested {fmtDate(r.createdAt)}</Txt> : null}
            </Card>
          ))}
        </View>
      ) : null}

      <CalendarModal key={`d-${datePicker ?? "x"}`} visible={datePicker != null} value={datePicker === "end" ? endDate : startDate}
        onCancel={() => setDatePicker(null)}
        onSelect={(iso) => { const t = datePicker; setDatePicker(null); if (t === "start") { setStartDate(iso); if (endDate < iso) setEndDate(iso); } else setEndDate(iso); }} />

      <ClockPicker key={`t-${timePicker ?? "x"}`} visible={timePicker != null} initial={timePicker === "end" ? endTime : startTime}
        onCancel={() => setTimePicker(null)}
        onConfirm={(hhmm) => { const t = timePicker; setTimePicker(null); if (t === "start") setStartTime(hhmm); else setEndTime(hhmm); }} />
    </Screen>
  );
}
