import { useState } from "react";
import { api, ApiError } from "@/api/client";
import { Button, Card, ErrorBox, Field, Screen, Txt } from "@/ui";

// A-05: same reply whether or not the account exists.
export default function Forgot() {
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
    <Screen>
      <Txt bold size={22}>Reset your password</Txt>
      <Card>
        {done ? (
          <Txt>If that email has an account, a reset link has been sent.</Txt>
        ) : (
          <>
            <Field label="Work email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
            <ErrorBox message={error} />
            <Button title="Send reset link" onPress={send} loading={busy} disabled={!email} />
          </>
        )}
      </Card>
    </Screen>
  );
}
