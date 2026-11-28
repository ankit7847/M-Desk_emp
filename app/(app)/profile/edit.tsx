import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api, ApiError } from "@/api/client";
import { useMe } from "@/auth/session";
import { useLoad } from "@/lib/useLoad";
import { Button, ErrorBox, Field, Screen, Txt } from "@/ui";
import { colors, radius } from "@/ui/theme";

// M-02 edit contact & address. One request per section; HR approves before the record changes.
// TODO(api): confirm the change field names ("phone", "personalEmail", "currentAddress") and where the current values live.
export default function EditProfile() {
  const me = useMe();
  const router = useRouter();
  const load = useCallback(() => api<any>("/api/profile"), []);
  const { data } = useLoad(load);
  const e = data?.employee ?? data ?? {};
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [orig, setOrig] = useState({ phone: "", email: "", address: "" });

  useEffect(() => {
    if (!data) return;
    const v = { phone: String(e.phone ?? e.mobile ?? ""), email: String(e.personalEmail ?? e.email ?? ""), address: String(e.currentAddress ?? e.address ?? "") };
    setOrig(v); setPhone(v.phone); setEmail(v.email); setAddress(v.address);
  }, [data]);

  async function submit() {
    setBusy(true); setErr(null);
    try {
      if (phone !== orig.phone || email !== orig.email) await api("/api/profile/changes", { json: { section: "contact", changes: { phone, personalEmail: email } } });
      if (address !== orig.address) await api("/api/profile/changes", { json: { section: "address", changes: { currentAddress: address } } });
      router.replace("/(app)/profile/changes" as any);
    } catch (x) { setErr(x instanceof ApiError ? x.message : "Could not reach the server."); }
    finally { setBusy(false); }
  }
  const dirty = phone !== orig.phone || email !== orig.email || address !== orig.address;

  return (
    <Screen>
      <Field label="Full name" icon="person-outline" value={me.employee?.name ?? ""} editable={false} />
      <Field label="Mobile number *" icon="phone-portrait-outline" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Field label="Personal email *" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Current address *" value={address} onChangeText={setAddress} multiline />
      <View style={{ flexDirection: "row", gap: 8, backgroundColor: colors.warnBg, padding: 10, borderRadius: radius.md }}>
        <Ionicons name="information-circle-outline" size={16} color={colors.warn} />
        <Txt size={11} color={colors.warn} style={{ flex: 1 }}>Changes go to HR for approval before they update your record.</Txt>
      </View>
      <ErrorBox message={err} />
      <Button title="Submit for approval" icon="paper-plane-outline" onPress={submit} loading={busy} disabled={!dirty} />
    </Screen>
  );
}
