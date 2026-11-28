import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { api, ApiError } from "@/api/client";
import { useSession } from "@/auth/session";
import { Button, Card, ErrorBox, Field, Screen, Txt } from "@/ui";

// A-06: first sign-in (mustChangePassword) or a reset/invite link opened with ?token=...
export default function SetPassword() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const { refresh } = useSession();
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
    <Screen>
      <Txt bold size={22}>Choose your password</Txt>
      <Card>
        {!token ? <Field label="Current (temporary) password" value={current} onChangeText={setCurrent} secureTextEntry /> : null}
        <Field label="New password" value={next} onChangeText={setNext} secureTextEntry />
        <Field label="Confirm password" value={confirm} onChangeText={setConfirm} secureTextEntry />
        {rules.map(([label, ok]) => <Txt key={label} size={12} color={ok ? "#1E7B4F" : "#6B7A72"}>{ok ? "✓" : "○"} {label}</Txt>)}
        <ErrorBox message={error} />
        <Button title="Save and continue" onPress={save} loading={busy} disabled={!valid} />
      </Card>
    </Screen>
  );
}
