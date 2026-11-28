import { useState } from "react";
import { api, ApiError } from "@/api/client";
import { useSession } from "@/auth/session";
import { Button, ErrorBox, Field, Screen, Txt } from "@/ui";
import { colors } from "@/ui/theme";

// M-05 change password. On success every session ends (including this one): sign in again.
export default function ChangePassword() {
  const { refresh } = useSession();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const rules = [["At least 8 characters", next.length >= 8], ["At least one letter", /[A-Za-z]/.test(next)], ["At least one digit", /\d/.test(next)]] as const;
  const valid = rules.every(([, ok]) => ok) && next === confirm && current.length > 0;

  async function save() {
    setBusy(true); setErr(null);
    try { await api("/api/auth/change-password", { json: { currentPassword: current, newPassword: next } }); await refresh(); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not reach the server."); }
    finally { setBusy(false); }
  }
  return (
    <Screen>
      <Field label="Current password" icon="lock-closed-outline" value={current} onChangeText={setCurrent} secureTextEntry />
      <Field label="New password" icon="lock-closed-outline" value={next} onChangeText={setNext} secureTextEntry />
      <Field label="Confirm password" icon="lock-closed-outline" value={confirm} onChangeText={setConfirm} secureTextEntry />
      {rules.map(([l, ok]) => <Txt key={l} size={12} color={ok ? colors.ok : colors.muted}>{ok ? "✓" : "○"} {l}</Txt>)}
      <ErrorBox message={err} />
      <Button title="Change password" onPress={save} loading={busy} disabled={!valid} />
    </Screen>
  );
}
