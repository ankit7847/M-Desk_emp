import { useEffect } from "react";
import { Slot, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SessionProvider, useSession } from "@/auth/session";
import { Loading } from "@/ui";

/** Sends the user where their session says: sign-in, new password, "no employee record", or Home. */
function Gate() {
  const { state } = useSession();
  const segments = useSegments();
  const router = useRouter();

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
    if (!state.me.employee) {
      if (first !== "no-employee") router.replace("/no-employee");
      return;
    }
    if (first !== "(app)") router.replace("/(app)/home");
  }, [state, segments, router]);

  if (state.status === "loading") return <Loading />;
  // Don't render a screen that doesn't match the session; the redirect above runs right after.
  const first = segments[0] as string | undefined;
  const second = (segments as string[])[1];
  const ok =
    state.status === "signedOut" ? first === "(auth)"
    : state.session.mustChangePassword ? second === "set-password"
    : !state.me.employee ? first === "no-employee"
    : first === "(app)";
  if (!ok) return <Loading />;
  return <Slot />;
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Gate />
    </SessionProvider>
  );
}
