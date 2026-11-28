import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts } from "./theme";

/** Bottom tab bar look from the design: active icon sits in a light green pill. */
export const tabScreenOptions = {
  headerShown: false,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.muted,
  tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 10 },
  tabBarStyle: { backgroundColor: "#fff", borderTopColor: colors.border, height: 64, paddingTop: 6, paddingBottom: 8 },
} as const;

export const tabIcon = (name: keyof typeof Ionicons.glyphMap) =>
  function TabIcon({ focused, color }: { focused: boolean; color: unknown }) {
    return (
      <View style={{ width: 46, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: focused ? colors.primaryLight : "transparent" }}>
        <Ionicons name={name} size={18} color={String(color)} />
      </View>
    );
  };

/** Green header used by every module that is a stack of screens (Policies, Profile ...). */
export const stackOptions = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: "#fff",
  headerTitleStyle: { fontFamily: fonts.semibold, fontSize: 17 },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
} as const;
