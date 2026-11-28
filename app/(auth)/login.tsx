import { ComponentRef, useEffect, useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Link } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api, ApiError } from "@/api/client";
import { useSession } from "@/auth/session";
import { Button, ErrorBox, Eyebrow, Field, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

function Logo() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" }}>
      <Ionicons name="leaf" size={22} color="#2E8B4F" />
      <View>
        <Text style={{ fontFamily: fonts.bold, fontSize: 20, color: colors.primary, letterSpacing: 0.4 }}>M-DESK</Text>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 6, color: colors.muted, letterSpacing: 1.4, marginTop: -2 }}>CUSTOM PLATFORM</Text>
      </View>
    </View>
  );
}

function Segmented({ value, onChange }: { value: "otp" | "password"; onChange: (v: "otp" | "password") => void }) {
  const item = (v: "otp" | "password", label: string) => (
    <Pressable onPress={() => onChange(v)} style={{ flex: 1, paddingVertical: 8, borderRadius: radius.sm, alignItems: "center", backgroundColor: value === v ? "#fff" : "transparent" }}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: value === v ? colors.primary : colors.muted }}>{label}</Text>
    </Pressable>
  );
  return <View style={{ flexDirection: "row", backgroundColor: "#ECEEE8", borderRadius: radius.md, padding: 3 }}>{item("otp", "Mobile OTP")}{item("password", "Email & password")}</View>;
}

/** Six boxes over one hidden input (A-03). */
function CodeBoxes({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <Pressable onPress={() => ref.current?.focus()} style={{ flexDirection: "row", gap: 8 }}>
      {Array.from({ length: 6 }).map((_, i) => {
        const on = i === value.length;
        return (
          <View key={i} style={{ flex: 1, height: 50, borderRadius: radius.md, borderWidth: 1.5, borderColor: on ? colors.primary : value[i] ? "#BFE2CF" : colors.border, backgroundColor: value[i] ? colors.okBg : "#fff", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 20, color: colors.text }}>{value[i] ?? ""}</Text>
          </View>
        );
      })}
      <TextInput ref={ref} value={value} onChangeText={(t) => onChange(t.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" maxLength={6} autoFocus textContentType="oneTimeCode" style={{ position: "absolute", opacity: 0, width: 1, height: 1 }} />
    </Pressable>
  );
}

// A-02 / A-03 mobile OTP, A-04 email + password. Both create the same mdesk_session cookie.
export default function Login() {
  const { refresh, state, lastSession } = useSession();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<"otp" | "password">("otp");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const digits = phone.replace(/\D/g, "");
  const phoneFull = () => (digits.length === 10 ? `+91${digits}` : digits.startsWith("91") && digits.length === 12 ? `+${digits}` : phone.trim());

  async function finish() {
    await refresh();
    setNote(true);
  }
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

  const sendOtp = () => run(async () => { await api("/api/auth/otp/send", { json: { phone: phoneFull() } }); setSent(true); setOtp(""); setWait(45); });
  const verifyOtp = () => run(async () => { await api("/api/auth/otp/verify", { json: { phone: phoneFull(), otp } }); await finish(); });
  const signIn = () => run(async () => { await api("/api/auth/login", { json: { email: email.trim(), password } }); await finish(); });

  // Auto-verify when all six digits are in.
  useEffect(() => {
    if (sent && otp.length === 6 && !busy) verifyOtp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const masked = digits.length >= 10 ? `+91 ${digits.slice(0, 5)} ••${digits.slice(-3)}` : phone;

  // A-03
  if (mode === "otp" && sent) {
    return (
      <Screen padded={false}>
        <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 22, gap: 14 }}>
          <Ionicons name="arrow-back" size={22} color={colors.text} onPress={() => { setSent(false); setOtp(""); setError(null); }} />
          <Logo />
          <Eyebrow text="Verify it's you" />
          <Text style={{ fontFamily: fonts.serif, fontSize: 26, color: colors.text }}>Enter the code</Text>
          <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.muted }}>
            Sent to <Text style={{ fontFamily: fonts.semibold, color: colors.text }}>{masked}</Text> · <Text onPress={() => { setSent(false); setOtp(""); }} style={{ fontFamily: fonts.semibold, color: colors.primary }}>Change</Text>
          </Text>
          <CodeBoxes value={otp} onChange={setOtp} />
          <ErrorBox message={error} />
          <Button title={busy ? "Verifying..." : "Verify"} onPress={verifyOtp} loading={busy} disabled={otp.length < 6} />
          <Pressable onPress={wait > 0 || busy ? undefined : sendOtp} style={{ alignItems: "center", paddingVertical: 6 }}>
            <Txt size={13} muted={wait > 0} color={wait > 0 ? undefined : colors.primary} bold={wait === 0}>{wait > 0 ? `Resend in 0:${String(wait).padStart(2, "0")}` : "Send a new code"}</Txt>
          </Pressable>
          {note && state.status === "signedOut" ? <ErrorBox message={`Login worked but the session was not kept. Server said: ${JSON.stringify(lastSession)?.slice(0, 200)}`} /> : null}
        </View>
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      {/* banner (the web design has a line illustration here) */}
      <View style={{ height: 120 + insets.top, backgroundColor: "#E9F1EA", justifyContent: "flex-end", alignItems: "flex-end", overflow: "hidden" }}>
        <Ionicons name="leaf" size={150} color="#D2E3D6" style={{ marginRight: -20, marginBottom: -30 }} />
      </View>
      <View style={{ paddingHorizontal: 22, gap: 14, marginTop: -26 }}>
        <View style={{ backgroundColor: colors.bg, alignSelf: "flex-start", padding: 4, borderRadius: 8 }}><Logo /></View>
        <Eyebrow text="M-DESK · Employee" />
        <Text style={{ fontFamily: fonts.serif, fontSize: 26, color: colors.text }}>Welcome</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.muted }}>
          {mode === "otp" ? "Sign in with the mobile number on your HR record. We'll text a 6-digit code." : "For staff who have a work email."}
        </Text>
        {state.status === "signedOut" && state.expired ? <ErrorBox message="You've been signed out. Sign in again to continue." /> : null}
        <Segmented value={mode} onChange={(m) => { setMode(m); setError(null); }} />

        {mode === "otp" ? (
          <>
            <View style={{ gap: 5 }}>
              <Txt size={12} bold>Mobile number</Txt>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <View style={{ height: 46, paddingHorizontal: 12, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: "#fff", justifyContent: "center" }}>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.text }}>IN +91</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <PhoneInput value={phone} onChange={setPhone} />
                </View>
              </View>
            </View>
            <ErrorBox message={error} />
            <Button title="Send OTP" icon="paper-plane-outline" onPress={sendOtp} loading={busy} disabled={digits.length < 10} />
          </>
        ) : (
          <>
            <Field label="Work email" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
            <Field label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword} secureTextEntry />
            <Link href="/(auth)/forgot" style={{ alignSelf: "flex-end" }}><Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.primary }}>Forgot password?</Text></Link>
            <ErrorBox message={error} />
            <Button title="Sign in" icon="log-in-outline" onPress={signIn} loading={busy} disabled={!email || !password} />
          </>
        )}
        {note && state.status === "signedOut" ? <ErrorBox message={`Login worked but the session was not kept. Server said: ${JSON.stringify(lastSession)?.slice(0, 200)}`} /> : null}
        <View style={{ alignItems: "center", gap: 2, marginTop: 24, marginBottom: 24 }}>
          <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: colors.muted }}>Use the mobile number registered with HR.</Text>
          <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: colors.muted }}>Number changed? <Text style={{ fontFamily: fonts.semibold, color: colors.primary }}>Contact HR</Text></Text>
        </View>
      </View>
    </Screen>
  );
}

function PhoneInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ height: 46, borderRadius: radius.md, borderWidth: 1.5, borderColor: focus ? colors.primary : colors.border, backgroundColor: "#fff", justifyContent: "center", paddingHorizontal: 12 }}>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="phone-pad"
        placeholder="98765 44410"
        placeholderTextColor={colors.muted}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={{ fontSize: 15, fontFamily: fonts.regular, color: colors.text, padding: 0 }}
      />
    </View>
  );
}
