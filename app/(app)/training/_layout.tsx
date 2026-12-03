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
    <Pressable onPress={() => router.navigate(to as any)} style={{ flex: 1, alignItems: "center", justifyContent: "flex-start", gap: 4, paddingHorizontal: 2 }}>
      <View style={{ height: 26, justifyContent: "center" }}><Ionicons name={icon} size={22} color={color} /></View>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 13, color, textAlign: "center", width: "100%" }}>{label}</Text>
    </Pressable>
  );
}

// Persistent Training / Request / Availability / Calendar footer on every training screen.
function TrainingFooter() {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const active = path.endsWith("/request") ? "request" : path.endsWith("/availability") ? "availability" : path.endsWith("/calendar") ? "calendar" : "training";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, paddingBottom: 10 + insets.bottom }}>
      <FooterItem active={active === "training"} label="Training" icon="grid-outline" to="/(app)/training" />
      <FooterItem active={active === "request"} label="Request" icon="create-outline" to="/(app)/training/request" />
      <FooterItem active={active === "availability"} label="Availablity" icon="search-outline" to="/(app)/training/availability" />
      <FooterItem active={active === "calendar"} label="Calendar" icon="calendar-outline" to="/(app)/training/calendar" />
    </View>
  );
}

export default function TrainingStack() {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={stackOptions}>
          <Stack.Screen name="index" options={{ title: "My Training" }} />
          <Stack.Screen name="request" options={{ title: "Request Training" }} />
          <Stack.Screen name="availability" options={{ title: "Available Training" }} />
          <Stack.Screen name="calendar" options={{ title: "My Calendar" }} />
        </Stack>
      </View>
      <TrainingFooter />
    </View>
  );
}
