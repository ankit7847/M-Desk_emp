import { useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api, ApiError } from "@/api/client";
import { Button, ErrorBox, Eyebrow, Field, Logo, Screen } from "@/ui";
import { colors, fonts } from "@/ui/theme";

// A-05: same reply whether or not the account exists.
export default function Forgot() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      await api("/api/auth/forgot-password", { json: { email: email.trim() } });
      setDone(true);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen padded={false}>
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 22, gap: 14 }}>
        <Ionicons name="arrow-back" size={22} color={colors.text} onPress={() => router.back()} />
        <Logo />
        <Eyebrow text="Account recovery" />
        <Text style={{ fontFamily: fonts.serif, fontSize: 26, color: colors.text }}>Reset your password</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.muted }}>Enter your work email. If it has an account, we'll email a reset link.</Text>
        {done ? (
          <View style={{ flexDirection: "row", gap: 8, backgroundColor: colors.okBg, padding: 12, borderRadius: 12 }}>
            <Ionicons name="checkmark-circle-outline" size={18} color={colors.ok} />
            <Text style={{ flex: 1, fontFamily: fonts.medium, fontSize: 12, color: colors.ok }}>If that email has an account, a reset link has been sent.</Text>
          </View>
        ) : (
          <>
            <Field label="Work email" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
            <ErrorBox message={error} />
            <Button title="Send reset link" icon="paper-plane-outline" onPress={send} loading={busy} disabled={!email} />
          </>
        )}
      </View>
    </Screen>
  );
}
