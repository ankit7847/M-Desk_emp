import { Alert, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSession } from "@/auth/session";
import { Button, IconBubble, Screen, Txt } from "@/ui";
import { colors, radius, tints } from "@/ui/theme";

// M-04 settings. Only Change password and Log out call the server; the rest are device preferences (not built yet).
export default function Settings() {
  const router = useRouter();
  const { signOut } = useSession();
  const confirmLogout = () => Alert.alert("Log out?", "You will need to sign in again.", [{ text: "Cancel", style: "cancel" }, { text: "Log out", style: "destructive", onPress: () => { signOut(); } }]);
  return (
    <Screen>
      <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
        <Pressable onPress={() => router.push("/(app)/profile/password" as any)} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }}>
          <IconBubble icon="lock-closed-outline" tint={tints.green} size={36} />
          <View style={{ flex: 1 }}><Txt bold size={13}>Change password</Txt></View>
          <Ionicons name="chevron-forward" size={15} color={colors.muted} />
        </Pressable>
      </View>
      <Txt size={11} muted>Auto-logout, language and notification switches are device preferences and will be added with the push work.</Txt>
      <Button title="Log out" icon="log-out-outline" variant="danger" onPress={confirmLogout} />
    </Screen>
  );
}
