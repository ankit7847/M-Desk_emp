import { useState } from "react";
import { View } from "react-native";
import { Link } from "expo-router";
import { api, ApiError } from "@/api/client";
import { useSession } from "@/auth/session";
import { Button, Card, Chip, ErrorBox, Field, Row, Screen, Txt } from "@/ui";

// A-02 / A-03 mobile OTP, A-04 email + password. Both create the same mdesk_session cookie.
export default function Login() {
  const { refresh, state, lastSession } = useSession();
  const [mode, setMode] = useState<"otp" | "password">("otp");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const phoneFull = () => {
    const d = phone.replace(/\D/g, "");
    return d.length === 10 ? `+91${d}` : d.startsWith("91") && d.length === 12 ? `+${d}` : phone.trim();
  };

  // After a successful login call, the session must show up. If not, say so (cookie not kept?) instead of doing nothing.
  async function finish() {
    await refresh();
    await new Promise((r) => setTimeout(r, 50));
    setError((cur) => cur ?? null);
    setNote(true);
  }
  const [note, setNote] = useState(false);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  const sendOtp = () => run(async () => { await api("/api/auth/otp/send", { json: { phone: phoneFull() } }); setSent(true); });
  const verifyOtp = () => run(async () => { await api("/api/auth/otp/verify", { json: { phone: phoneFull(), otp } }); await finish(); });
  const signIn = () => run(async () => { await api("/api/auth/login", { json: { email: email.trim(), password } }); await finish(); });

  return (
    <Screen>
      <View style={{ height: 40 }} />
      <Txt bold size={26}>Welcome</Txt>
      {state.status === "signedOut" && state.expired ? <ErrorBox message="You've been signed out. Sign in again to continue." /> : null}
      <Row style={{ justifyContent: "flex-start" }}>
        <Chip label="Mobile OTP" active={mode === "otp"} onPress={() => setMode("otp")} />
        <Chip label="Email & password" active={mode === "password"} onPress={() => setMode("password")} />
      </Row>
      <Card>
        {mode === "otp" ? (
          <>
            <Field label="Mobile number (as on your HR record)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="98765 44410" editable={!sent} />
            {sent ? <Field label="6-digit code" value={otp} onChangeText={setOtp} keyboardType="number-pad" maxLength={6} /> : null}
            <ErrorBox message={error} />
            {sent ? (
              <>
                <Button title="Verify" onPress={verifyOtp} loading={busy} disabled={otp.length < 6} />
                <Button title="Send a new code" variant="outline" onPress={sendOtp} disabled={busy} />
              </>
            ) : (
              <Button title="Send OTP" onPress={sendOtp} loading={busy} disabled={phone.replace(/\D/g, "").length < 10} />
            )}
          </>
        ) : (
          <>
            <Field label="Work email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
            <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
            <ErrorBox message={error} />
            <Button title="Sign in" onPress={signIn} loading={busy} disabled={!email || !password} />
            <Link href="/(auth)/forgot"><Txt color="#0F4D34" bold>Forgot password?</Txt></Link>
          </>
        )}
      </Card>
      {note && state.status === "signedOut" ? (
        <ErrorBox message={`Login worked but the session was not kept. Server said: ${JSON.stringify(lastSession)?.slice(0, 200)}`} />
      ) : null}
      <Txt size={12} muted>Number changed? Contact HR.</Txt>
    </Screen>
  );
}
