import { useEffect, useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { api, ApiError } from "@/api/client";
import { useProfile } from "@/lib/profile";
import { Button, ErrorBox, Field, Screen, Txt } from "@/ui";
import { colors, radius } from "@/ui/theme";

// M-02 edit profile. ?section=personal edits nationality / religion; otherwise contact & address.
// One change request per section; HR approves before the record changes.
// TODO(api): confirm the change field names ("phone", "personalEmail", "currentAddress", "nationality", "religion").
export default function EditProfile() {
  const router = useRouter();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const personal = section === "personal";
  const { employee: e, loading } = useProfile();

  const [v, setV] = useState({ phone: "", email: "", address: "", nationality: "", religion: "" });
  const [orig, setOrig] = useState(v);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    const now = {
      phone: String(e.phone ?? e.mobile ?? ""),
      email: String(e.personalEmail ?? e.email ?? ""),
      address: String(e.currentAddress ?? e.address ?? ""),
      nationality: String(e.nationality ?? ""),
      religion: String(e.religion ?? ""),
    };
    setOrig(now); setV(now);
    // Fill the form once, when the profile has loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const set = (k: keyof typeof v) => (t: string) => setV((p) => ({ ...p, [k]: t }));
  const changed = (...ks: (keyof typeof v)[]) => ks.some((k) => v[k] !== orig[k]);

  async function submit() {
    setBusy(true); setErr(null);
    try {
      if (personal) {
        await api("/api/profile/changes", { json: { section: "personal", changes: { nationality: v.nationality.trim(), religion: v.religion.trim() } } });
      } else {
        if (changed("phone", "email")) await api("/api/profile/changes", { json: { section: "contact", changes: { phone: v.phone, personalEmail: v.email } } });
        if (changed("address")) await api("/api/profile/changes", { json: { section: "address", changes: { currentAddress: v.address } } });
      }
      router.replace("/(app)/profile/changes" as any);
    } catch (x) { setErr(x instanceof ApiError ? x.message : "Could not reach the server."); }
    finally { setBusy(false); }
  }
  const dirty = personal ? changed("nationality", "religion") : changed("phone", "email", "address");

  return (
    <Screen>
      <Stack.Screen options={{ title: personal ? "Edit Personal Details" : "Edit Profile" }} />
      {personal ? (
        <>
          <Field label="Nationality" icon="flag-outline" value={v.nationality} onChangeText={set("nationality")} autoCapitalize="characters" maxLength={60} />
          <Field label="Religion" value={v.religion} onChangeText={set("religion")} maxLength={60} />
        </>
      ) : (
        <>
          <Field label="Full name" icon="person-outline" value={e.name ?? ""} editable={false} />
          <Field label="Mobile number *" icon="phone-portrait-outline" value={v.phone} onChangeText={set("phone")} keyboardType="phone-pad" />
          <Field label="Personal email *" icon="mail-outline" value={v.email} onChangeText={set("email")} autoCapitalize="none" keyboardType="email-address" />
          <Field label="Current address *" value={v.address} onChangeText={set("address")} multiline />
        </>
      )}
      <View style={{ flexDirection: "row", gap: 8, backgroundColor: colors.warnBg, padding: 10, borderRadius: radius.md }}>
        <Ionicons name="information-circle-outline" size={16} color={colors.warn} />
        <Txt size={11} color={colors.warn} style={{ flex: 1 }}>Changes go to HR for approval before they update your record.</Txt>
      </View>
      <ErrorBox message={err} />
      <Button title="Submit for approval" icon="paper-plane-outline" onPress={submit} loading={busy} disabled={!dirty} />
    </Screen>
  );
}
