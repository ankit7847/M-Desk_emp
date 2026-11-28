import { Stack } from "expo-router";
import { colors, fonts } from "@/ui/theme";

// Home is the launchpad. Each module opens full screen with its own bottom tabs and a back arrow to Home.
export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: colors.primary }, headerTintColor: "#fff", headerTitleStyle: { fontFamily: fonts.semibold, fontSize: 17 }, headerShadowVisible: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="home" options={{ headerShown: false }} />
      <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
      <Stack.Screen name="attendance" options={{ title: "Attendance" }} />
      <Stack.Screen name="leave" options={{ title: "Leave" }} />
      <Stack.Screen name="payroll" options={{ title: "Payroll" }} />
      <Stack.Screen name="payslip/[id]" options={{ title: "Payslip" }} />
      <Stack.Screen name="tasks" options={{ title: "My Tasks" }} />
      <Stack.Screen name="claims" options={{ title: "Claims" }} />
      <Stack.Screen name="tax" options={{ title: "Income Tax" }} />
      <Stack.Screen name="documents" options={{ title: "HR Documents" }} />
      <Stack.Screen name="policies" options={{ title: "Company Policies" }} />
      <Stack.Screen name="training" options={{ title: "Training" }} />
      <Stack.Screen name="feedback" options={{ title: "Feedback" }} />
      <Stack.Screen name="rooms" options={{ title: "Meeting Rooms" }} />
      <Stack.Screen name="profile" options={{ title: "Profile & Settings" }} />
    </Stack>
  );
}
