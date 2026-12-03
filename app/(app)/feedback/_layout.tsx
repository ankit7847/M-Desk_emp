import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { stackOptions } from "@/ui/tabs";
import { colors, fonts } from "@/ui/theme";

function FooterItem({ active, label, icon, to }: { active: boolean; label: string; icon: keyof typeof Ionicons.glyphMap; to: string }) {
  const router = useRouter();
  const color = active ? colors.accent : colors.text;
  return (
    <Pressable onPress={() => router.navigate(to as any)} style={{ flex: 1, alignItems: "center", justifyContent: "flex-start", gap: 4, paddingHorizontal: 4 }}>
      <View style={{ height: 26, justifyContent: "center" }}><Ionicons name={icon} size={22} color={color} /></View>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 13, color, textAlign: "center", width: "100%" }}>{label}</Text>
    </Pressable>
  );
}

// Persistent My Tickets / Submit Ticket footer on every feedback screen.
function FeedbackFooter() {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const active = path.endsWith("/submit") ? "submit" : "mytickets";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, paddingBottom: 10 + insets.bottom }}>
      <FooterItem active={active === "mytickets"} label="My Tickets" icon="grid-outline" to="/(app)/feedback" />
      <FooterItem active={active === "submit"} label="Submit Ticket" icon="create-outline" to="/(app)/feedback/submit" />
    </View>
  );
}

export default function FeedbackStack() {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={stackOptions}>
          <Stack.Screen name="index" options={{ title: "My Feedback Tickets" }} />
          <Stack.Screen name="submit" options={{ title: "Submit Feedback Ticket" }} />
        </Stack>
      </View>
      <FeedbackFooter />
    </View>
  );
}
