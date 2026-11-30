import { useState } from "react";
import { Image, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api, ApiError, filePart } from "@/api/client";
import { pickFile, takePhoto, type Picked } from "@/lib/files";
import { todayIST } from "@/lib/format";
import { Button, Chip, ErrorBox, Field, Screen, Txt } from "@/ui";
import { colors, radius } from "@/ui/theme";

const CATEGORIES = ["Travel", "Lodging", "Food", "Fuel", "Mobile"];

// H-02 new claim (multipart): category, amount (<= 5,00,000), expenseDate, project, description (<= 300), one receipt.
export default function NewClaim() {
  const router = useRouter();
  const [category, setCategory] = useState("Travel");
  const [expenseDate, setDate] = useState(todayIST());
  const [amount, setAmount] = useState("");
  const [project, setProject] = useState("");
  const [description, setDesc] = useState("");
  const [receipt, setReceipt] = useState<Picked>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    setBusy(true); setErr(null);
    try {
      const form = new FormData();
      form.append("category", category);
      form.append("amount", amount);
      form.append("expenseDate", expenseDate);
      if (project) form.append("project", project);
      form.append("description", description);
      if (receipt) form.append("receipt", await filePart(receipt.uri, receipt.name, receipt.type), receipt.name);
      await api("/api/hr/claims", { method: "POST", form });
      router.replace("/(app)/claims" as any);
    } catch (e) { setErr(e instanceof ApiError ? e.message : "Could not reach the server."); }
    finally { setBusy(false); }
  }

  return (
    <Screen>
      <Txt size={12} bold>Category *</Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {CATEGORIES.map((c) => <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />)}
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Expense date *" icon="calendar-outline" value={expenseDate} onChangeText={setDate} /></View>
        <View style={{ flex: 1 }}><Field label="Amount (₹) *" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" /></View>
      </View>
      <Field label="Project" icon="folder-outline" value={project} onChangeText={setProject} />
      <Field label="Description" value={description} onChangeText={setDesc} multiline maxLength={300} />
      <Txt size={12} bold>Receipt (one file)</Txt>
      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        {receipt && receipt.type.startsWith("image") ? <Image source={{ uri: receipt.uri }} style={{ width: 54, height: 54, borderRadius: radius.md }} /> : null}
        {receipt && !receipt.type.startsWith("image") ? <Txt size={11}>{receipt.name}</Txt> : null}
        <Pressable onPress={async () => { const p = await takePhoto(); if (p) setReceipt(p); }} style={{ width: 54, height: 54, borderRadius: radius.md, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="camera-outline" size={22} color={colors.primary} />
        </Pressable>
        <Pressable onPress={async () => { const p = await pickFile(); if (p) setReceipt(p); }} style={{ width: 54, height: 54, borderRadius: radius.md, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="attach-outline" size={22} color={colors.primary} />
        </Pressable>
      </View>
      <ErrorBox message={err} />
      <Button title="Submit claim" icon="paper-plane-outline" onPress={submit} loading={busy} disabled={!amount || Number(amount) <= 0} />
    </Screen>
  );
}
