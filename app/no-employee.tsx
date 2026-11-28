import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, Screen, Txt } from "@/ui";
import { useSession } from "@/auth/session";
import { colors, fonts } from "@/ui/theme";

// A-07: signed in, but the account is not linked to an employee record (e.g. an admin-only account).
export default function NoEmployee() {
  const { signOut, lastSession, lastMe } = useSession();
  return (
    <Screen>
      <View style={{ alignItems: "center", gap: 10, marginTop: 80, paddingHorizontal: 10 }}>
        <View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: "#FDF1D8", alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="person-remove-outline" size={30} color="#B7791F" />
        </View>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.text }}>No employee profile yet</Text>
        <Txt size={12} muted style={{ textAlign: "center" }}>Your account isn't linked to an employee record, so attendance, leave and payslips can't be shown. HR links it when your onboarding is done.</Txt>
      </View>
      <Button title="Sign out" icon="log-out-outline" variant="outline" onPress={signOut} />
      <Txt size={10} muted>{`debug session: ${JSON.stringify(lastSession)?.slice(0, 250)}\ndebug me: ${JSON.stringify(lastMe)?.slice(0, 250)}`}</Txt>
    </Screen>
  );
}
