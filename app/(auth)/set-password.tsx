import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { api, ApiError } from "@/api/client";
import { useSession } from "@/auth/session";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, ErrorBox, Eyebrow, Field, Logo, Screen, Txt } from "@/ui";
import { colors, fonts } from "@/ui/theme";

// A-06: first sign-in (mustChangePassword) or a reset/invite link opened with ?token=...
export default function SetPassword() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const { refresh } = useSession();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rules = [
    ["At least 8 characters", next.length >= 8],
    ["At least one letter", /[A-Za-z]/.test(next)],
    ["At least one digit", /\d/.test(next)],
  ] as const;
  const valid = rules.every(([, ok]) => ok) && next === confirm && (token ? true : current.length > 0);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      if (token) await api("/api/auth/set-password", { json: { token, newPassword: next } });
      else await api("/api/auth/change-password", { json: { currentPassword: current, newPassword: next } });
      // Changing a password ends every session: sign in again.
      await refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen padded={false}>
      <View style={{ paddingTop: insets.top + 24, paddingHorizontal: 22, gap: 14 }}>
        <Logo />
        <Eyebrow text="First sign-in" />
        <Text style={{ fontFamily: fonts.serif, fontSize: 26, color: colors.text }}>Choose your password</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.muted }}>Your account was set up with a temporary password.</Text>
        {!token ? <Field label="Current (temporary) password" icon="lock-closed-outline" value={current} onChangeText={setCurrent} secureTextEntry /> : null}
        <Field label="New password" icon="lock-closed-outline" value={next} onChangeText={setNext} secureTextEntry />
        <Field label="Confirm password" icon="lock-closed-outline" value={confirm} onChangeText={setConfirm} secureTextEntry />
        <View style={{ gap: 6 }}>
          {rules.map(([label, ok]) => (
            <View key={label} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name={ok ? "checkmark-circle" : "ellipse-outline"} size={15} color={ok ? colors.ok : colors.muted} />
              <Txt size={12} color={ok ? colors.ok : colors.muted}>{label}</Txt>
            </View>
          ))}
        </View>
        <ErrorBox message={error} />
        <Button title="Save and continue" icon="checkmark" onPress={save} loading={busy} disabled={!valid} />
      </View>
    </Screen>
  );
}
