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

// Persistent My Booking / Book Room / Availability Search footer on every rooms screen.
function RoomsFooter() {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const active = path.endsWith("/book") ? "book" : path.endsWith("/availability") ? "availability" : "mybooking";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, paddingBottom: 10 + insets.bottom }}>
      <FooterItem active={active === "mybooking"} label="My Booking" icon="grid-outline" to="/(app)/rooms" />
      <FooterItem active={active === "book"} label="Book Room" icon="calendar-outline" to="/(app)/rooms/book" />
      <FooterItem active={active === "availability"} label="Availability Search" icon="search-outline" to="/(app)/rooms/availability" />
    </View>
  );
}

export default function RoomsStack() {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={stackOptions}>
          <Stack.Screen name="index" options={{ title: "My Booking" }} />
          <Stack.Screen name="book" options={{ title: "Book Room" }} />
          <Stack.Screen name="availability" options={{ title: "Availability Search" }} />
        </Stack>
      </View>
      <RoomsFooter />
    </View>
  );
}
