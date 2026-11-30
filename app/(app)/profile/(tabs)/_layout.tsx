import { Tabs } from "expo-router";
import { ProfileTabBar } from "@/ui/profile";
import { colors } from "@/ui/theme";

// Profile footer: Summary / Asset / Documents.
export default function ProfileTabs() {
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.primary } }} tabBar={(props) => <ProfileTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: "Summary" }} />
      <Tabs.Screen name="assets" options={{ title: "Asset" }} />
      <Tabs.Screen name="documents" options={{ title: "Documents" }} />
    </Tabs>
  );
}
