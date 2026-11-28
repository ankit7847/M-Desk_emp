import { Tabs } from "expo-router";
import { colors } from "@/ui/theme";

export default function AttendanceTabs() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarIcon: () => null, tabBarActiveTintColor: colors.primary }}>
      <Tabs.Screen name="index" options={{ title: "Clock In" }} />
      <Tabs.Screen name="history" options={{ title: "History" }} />
      <Tabs.Screen name="schedule" options={{ title: "Schedule" }} />
      <Tabs.Screen name="submit" options={{ title: "Submit" }} />
    </Tabs>
  );
}
