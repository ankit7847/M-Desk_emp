import { Tabs } from "expo-router";
import { colors } from "@/ui/theme";

export default function PayrollTabs() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarIcon: () => null, tabBarActiveTintColor: colors.primary }}>
      <Tabs.Screen name="index" options={{ title: "Salary" }} />
      <Tabs.Screen name="payslips" options={{ title: "Payslips" }} />
    </Tabs>
  );
}
