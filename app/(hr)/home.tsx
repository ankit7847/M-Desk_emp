import { View } from "react-native";
import { useSession } from "@/auth/session";
import { Button, Card, Screen, Txt } from "@/ui";

// Placeholder: real HR screens come with the design.
export default function HrHome() {
  const { state, signOut } = useSession();
  const name = state.status === "signedIn" ? (state.session as any)?.name ?? (state.session as any)?.user?.name : "";
  return (
    <Screen>
      <View style={{ height: 40 }} />
      <Card>
        <Txt serif size={20}>Hello, {name}</Txt>
        <Txt muted>HR app is coming soon. Your sign-in works.</Txt>
      </Card>
      <Button title="Sign out" icon="log-out-outline" variant="outline" onPress={signOut} />
    </Screen>
  );
}
