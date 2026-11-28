import { Tabs } from "expo-router";
import { tabIcon, tabScreenOptions } from "@/ui/tabs";

export default function AttendanceTabs() {
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="index" options={{ title: "Clock In", tabBarIcon: tabIcon("time-outline") }} />
      <Tabs.Screen name="history" options={{ title: "History", tabBarIcon: tabIcon("refresh-outline") }} />
      <Tabs.Screen name="schedule" options={{ title: "Schedule", tabBarIcon: tabIcon("calendar-outline") }} />
      <Tabs.Screen name="submit" options={{ title: "Submit", tabBarIcon: tabIcon("paper-plane-outline") }} />
    </Tabs>
  );
}
