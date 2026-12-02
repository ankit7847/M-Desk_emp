import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { stackOptions } from "@/ui/tabs";
import { colors, fonts } from "@/ui/theme";

function FooterItem({ active, label, icon, to, big }: { active: boolean; label: string; icon: keyof typeof Ionicons.glyphMap; to: string; big?: boolean }) {
  const router = useRouter();
  const color = active ? colors.accent : colors.text;
  return (
    <Pressable onPress={() => router.navigate(to as any)} style={{ flex: 1, alignItems: "center", gap: 3 }}>
      <View style={{ height: 30, justifyContent: "center", alignItems: "center" }}>
        <Ionicons name={icon} size={big ? 30 : 23} color={color} />
      </View>
      <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 13, color }}>{label}</Text>
    </Pressable>
  );
}

// Persistent Summary / Apply / Draft footer shown on every claims screen (including detail pages),
// which a Tabs navigator can't do without resetting when a sub-page is pushed.
function ClaimFooter() {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const active = path.endsWith("/new") ? "apply" : path.endsWith("/draft") ? "draft" : "summary";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, paddingBottom: 10 + insets.bottom }}>
      <FooterItem active={active === "summary"} label="Summary" icon="grid-outline" to="/(app)/claims" />
      <FooterItem active={active === "apply"} label="Apply" icon="add" to="/(app)/claims/new" big />
      <FooterItem active={active === "draft"} label="Draft" icon="clipboard-outline" to="/(app)/claims/draft" />
    </View>
  );
}

export default function ClaimsStack() {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={stackOptions}>
          <Stack.Screen name="index" options={{ title: "Claim Group" }} />
          <Stack.Screen name="details" options={{ title: "Claim Details" }} />
          <Stack.Screen name="new" options={{ title: "Apply" }} />
          <Stack.Screen name="draft" options={{ title: "Draft" }} />
          <Stack.Screen name="[id]" options={{ title: "Claim" }} />
        </Stack>
      </View>
      <ClaimFooter />
    </View>
  );
}
