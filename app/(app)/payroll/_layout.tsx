import { Tabs } from "expo-router";
import { tabIcon, useTabScreenOptions } from "@/ui/tabs";

export default function PayrollTabs() {
  return (
    <Tabs screenOptions={useTabScreenOptions()}>
      <Tabs.Screen name="index" options={{ title: "Salary", tabBarIcon: tabIcon("wallet-outline") }} />
      <Tabs.Screen name="payslips" options={{ title: "Payslips", tabBarIcon: tabIcon("document-text-outline") }} />
    </Tabs>
  );
}
