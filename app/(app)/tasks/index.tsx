import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api, ApiError } from "@/api/client";
import { CalendarModal, ClockPicker, dmy } from "@/ui/pickers";
import { ErrorBox, Screen } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const CREAM = "#FBF4E6";

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <Text style={{ fontFamily: fonts.regular, fontSize: 16, color: colors.text }}>
      {label}{required ? <Text style={{ color: colors.danger }}>*</Text> : null}
    </Text>
  );
}

function ReqField({ value, onChangeText, placeholder, multiline, keyboardType }: { value: string; onChangeText: (t: string) => void; placeholder?: string; multiline?: boolean; keyboardType?: "default" | "numeric" }) {
  return (
    <View style={{ backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 14, justifyContent: "center", minHeight: multiline ? 150 : 56, paddingVertical: multiline ? 14 : 0 }}>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} multiline={multiline} keyboardType={keyboardType}
        style={{ fontFamily: fonts.regular, fontSize: 15, color: colors.text, padding: 0, textAlignVertical: multiline ? "top" : "center", minHeight: multiline ? 120 : undefined }} />
    </View>
  );
}

// A tappable field that opens a picker (date / time).
function TapField({ text, placeholder, icon, onPress }: { text: string; placeholder: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ backgroundColor: CREAM, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text style={{ fontFamily: fonts.regular, fontSize: 15, color: text ? colors.text : colors.muted }}>{text || placeholder}</Text>
      <Ionicons name={icon} size={20} color={colors.muted} />
    </Pressable>
  );
}

// Create Task — log a timesheet entry.
export default function CreateTask() {
  const router = useRouter();
  const [project, setProject] = useState("");
  const [subProject, setSubProject] = useState("");
  const [date, setDate] = useState(""); // iso yyyy-mm-dd
  const [start, setStart] = useState(""); // HH:MM
  const [end, setEnd] = useState(""); // HH:MM
  const [remarks, setRemarks] = useState("");
  const [datePicker, setDatePicker] = useState(false);
  const [timePicker, setTimePicker] = useState<"start" | "end" | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    if (!project.trim() || !date || !start || !end || !remarks.trim()) { setErr("Please fill in all required fields."); return; }
    setBusy(true); setErr(null);
    try {
      await api("/api/hr/timesheet", { json: { project: project.trim(), subProject: subProject.trim() || null, date, startTime: start, endTime: end, remarks: remarks.trim() } });
      router.replace("/(app)/tasks/summary");
    } catch (e) { setErr(e instanceof ApiError ? e.message : "Could not save task."); }
    finally { setBusy(false); }
  }

  return (
    <Screen>
      <ErrorBox message={err} />

      <View style={{ gap: 8 }}>
        <FieldLabel label="Project " required />
        <ReqField value={project} onChangeText={setProject} placeholder="Enter project" />
      </View>

      <View style={{ gap: 8 }}>
        <FieldLabel label="Sub Project" />
        <ReqField value={subProject} onChangeText={setSubProject} placeholder="Enter sub project" />
      </View>

      <View style={{ gap: 8 }}>
        <FieldLabel label="Date " required />
        <TapField text={date ? dmy(date) : ""} placeholder="Select date" icon="calendar-outline" onPress={() => setDatePicker(true)} />
      </View>

      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1, gap: 8 }}>
          <FieldLabel label="Start Time " required />
          <TapField text={start} placeholder="Start Time" icon="time-outline" onPress={() => setTimePicker("start")} />
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          <FieldLabel label="End Time " required />
          <TapField text={end} placeholder="End Time" icon="time-outline" onPress={() => setTimePicker("end")} />
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <FieldLabel label="Remarks " required />
        <ReqField value={remarks} onChangeText={setRemarks} placeholder="Enter your comment" multiline />
      </View>

      <Pressable onPress={save} disabled={busy} style={{ backgroundColor: busy ? "#9FD3AC" : colors.primary, borderRadius: radius.md, paddingVertical: 17, alignItems: "center", marginTop: 4 }}>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 17, color: "#fff" }}>{busy ? "Saving…" : "Save"}</Text>
      </Pressable>

      <CalendarModal visible={datePicker} value={date} onCancel={() => setDatePicker(false)} onSelect={(iso) => { setDate(iso); setDatePicker(false); }} />
      <ClockPicker
        key={timePicker ?? "x"}
        visible={timePicker !== null}
        initial={(timePicker === "end" ? end : start) || "09:00"}
        onCancel={() => setTimePicker(null)}
        onConfirm={(hhmm) => { if (timePicker === "end") setEnd(hhmm); else setStart(hhmm); setTimePicker(null); }}
      />
    </Screen>
  );
}
