import { Tabs } from "expo-router";
import { tabIcon, useTabScreenOptions } from "@/ui/tabs";

export default function LeaveTabs() {
  return (
    <Tabs screenOptions={useTabScreenOptions()}>
      <Tabs.Screen name="index" options={{ title: "Balance", tabBarIcon: tabIcon("pie-chart-outline") }} />
      <Tabs.Screen name="apply" options={{ title: "Apply", tabBarIcon: tabIcon("add-circle-outline") }} />
      <Tabs.Screen name="history" options={{ title: "History", tabBarIcon: tabIcon("list-outline") }} />
    </Tabs>
  );
}
