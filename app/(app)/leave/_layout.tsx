import { Tabs } from "expo-router";
import { colors } from "@/ui/theme";

export default function LeaveTabs() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarIcon: () => null, tabBarActiveTintColor: colors.primary }}>
      <Tabs.Screen name="index" options={{ title: "Balance" }} />
      <Tabs.Screen name="apply" options={{ title: "Apply" }} />
      <Tabs.Screen name="history" options={{ title: "History" }} />
    </Tabs>
  );
}
