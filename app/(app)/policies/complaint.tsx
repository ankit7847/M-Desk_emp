import { useState } from "react";
import { Switch, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api, ApiError } from "@/api/client";
import { todayIST } from "@/lib/format";
import { Button, ErrorBox, Field, Screen, Txt } from "@/ui";
import { colors, radius } from "@/ui/theme";

// J-07 confidential complaint. Body { nature, incidentDate, incidentLocation, description (>= 20), witnesses, anonymous }.
export default function Complaint() {
  const router = useRouter();
  const [nature, setNature] = useState("");
  const [incidentDate, setDate] = useState(todayIST());
  const [incidentLocation, setPlace] = useState("");
  const [description, setDesc] = useState("");
  const [witnesses, setWit] = useState("");
  const [anonymous, setAnon] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit() {
    setBusy(true); setErr(null);
    try { await api("/api/hr/posh", { json: { nature, incidentDate, incidentLocation, description, witnesses, anonymous } }); setSent(true); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not reach the server."); }
    finally { setBusy(false); }
  }
  if (sent) {
    return (
      <Screen>
        <View style={{ alignItems: "center", gap: 8, marginTop: 40 }}>
          <Ionicons name="checkmark-circle-outline" size={44} color={colors.ok} />
          <Txt bold size={16}>Complaint submitted</Txt>
          <Txt size={12} muted style={{ textAlign: "center" }}>Only the Internal Committee can see it.</Txt>
        </View>
        <Button title="Done" onPress={() => router.replace("/(app)/policies" as any)} />
      </Screen>
    );
  }
  return (
    <Screen>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center", backgroundColor: "#E8F0FE", padding: 10, borderRadius: radius.md }}>
        <Ionicons name="lock-closed-outline" size={15} color="#2F5FD0" />
        <Txt size={11} color="#2F5FD0">Only the Internal Committee can read this.</Txt>
      </View>
      <Field label="Nature of complaint *" value={nature} onChangeText={setNature} />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Date *" value={incidentDate} onChangeText={setDate} /></View>
        <View style={{ flex: 1 }}><Field label="Place *" value={incidentLocation} onChangeText={setPlace} /></View>
      </View>
      <Field label="What happened *" value={description} onChangeText={setDesc} multiline placeholder="Describe what happened (at least 20 characters)" />
      <Field label="Witnesses (optional)" value={witnesses} onChangeText={setWit} />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Txt size={12}>Keep my name hidden</Txt>
        <Switch value={anonymous} onValueChange={setAnon} trackColor={{ true: colors.primary }} />
      </View>
      <ErrorBox message={err} />
      <Button title="Submit" icon="paper-plane-outline" onPress={submit} loading={busy} disabled={!nature || !incidentLocation || description.trim().length < 20} />
    </Screen>
  );
}
