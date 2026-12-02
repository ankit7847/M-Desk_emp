import { Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { colors, fonts } from "@/ui/theme";

// Reliable "back to dashboard": a nested Tabs navigator can swallow the default back arrow
// when a secondary tab is focused, so these modules navigate to Home explicitly.
function HomeBack() {
  return (
    <Pressable onPress={() => router.navigate("/(app)/home")} hitSlop={12} style={{ paddingRight: 8 }}>
      <Ionicons name="arrow-back" size={22} color="#fff" />
    </Pressable>
  );
}
const toHome = { headerLeft: () => <HomeBack /> };

// Home is the launchpad. Each module opens full screen with its own bottom tabs and a back arrow to Home.
export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: colors.primary }, headerTintColor: "#fff", headerTitleStyle: { fontFamily: fonts.semibold, fontSize: 17 }, headerShadowVisible: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="home" options={{ headerShown: false }} />
      <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
      <Stack.Screen name="attendance" options={{ title: "Attendance", ...toHome }} />
      <Stack.Screen name="attendance-request" options={{ title: "Submit Request" }} />
      <Stack.Screen name="leave" options={{ title: "Leave", ...toHome }} />
      <Stack.Screen name="leave-balance" options={{ title: "Leave Balance" }} />
      <Stack.Screen name="payroll" options={{ title: "Payroll", ...toHome }} />
      <Stack.Screen name="payslip/[id]" options={{ title: "Payslip" }} />
      <Stack.Screen name="tasks" options={{ headerShown: false }} />
      <Stack.Screen name="claims" options={{ headerShown: false }} />
      <Stack.Screen name="tax" options={{ headerShown: false }} />
      <Stack.Screen name="documents" options={{ headerShown: false }} />
      <Stack.Screen name="policies" options={{ headerShown: false }} />
      <Stack.Screen name="training" options={{ headerShown: false }} />
      <Stack.Screen name="feedback" options={{ headerShown: false }} />
      <Stack.Screen name="rooms" options={{ headerShown: false }} />
      <Stack.Screen name="profile" options={{ headerShown: false }} />
    </Stack>
  );
}
