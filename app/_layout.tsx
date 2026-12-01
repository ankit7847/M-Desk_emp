import { useEffect, useState } from "react";
import { Slot, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SessionProvider, useSession } from "@/auth/session";
import { Loading } from "@/ui";
import { Splash } from "@/ui/splash";
import { areaGroup, areaHome, areaOf } from "@/auth/roles";
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import { SourceSerif4_700Bold } from "@expo-google-fonts/source-serif-4";

/** Sends the user where their session says: sign-in, new password, "no employee record", or Home. */
function Gate() {
  const { state } = useSession();
  const segments = useSegments();
  const router = useRouter();
  // Keep the splash up for a moment so it doesn't flash.
  const [held, setHeld] = useState(true);
  useEffect(() => { const t = setTimeout(() => setHeld(false), 1400); return () => clearTimeout(t); }, []);

  useEffect(() => {
    if (state.status === "loading") return;
    const first = segments[0] as string | undefined;
    const second = (segments as string[])[1];
    if (state.status === "signedOut") {
      if (first !== "(auth)") router.replace("/(auth)/login");
      return;
    }
    if (state.session.mustChangePassword) {
      if (second !== "set-password") router.replace("/(auth)/set-password");
      return;
    }
    // Admin / HR land in their own area even without an employee record.
    const area = areaOf(state.session, state.me);
    if (area !== "employee") {
      if (first !== areaGroup[area]) router.replace(areaHome[area] as any);
      return;
    }
    if (!state.me.employee) {
      if (first !== "no-employee") router.replace("/no-employee");
      return;
    }
    if (first !== "(app)") router.replace("/(app)/home");
  }, [state, segments, router]);

  if (state.status === "loading" || held) return <Splash />;
  // Don't render a screen that doesn't match the session; the redirect above runs right after.
  const first = segments[0] as string | undefined;
  const second = (segments as string[])[1];
  const ok =
    state.status === "signedOut" ? first === "(auth)"
    : state.session.mustChangePassword ? second === "set-password"
    : areaOf(state.session, state.me) !== "employee" ? first === areaGroup[areaOf(state.session, state.me)]
    : !state.me.employee ? first === "no-employee"
    : first === "(app)";
  if (!ok) return <Loading />;
  return <Slot />;
}

export default function RootLayout() {
  const [loaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, SourceSerif4_700Bold });
  if (!loaded) return null;
  return (
    <SessionProvider>
      <StatusBar style="auto" />
      <Gate />
    </SessionProvider>
  );
}
