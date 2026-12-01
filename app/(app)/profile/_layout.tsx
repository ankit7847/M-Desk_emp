import type { ColorValue } from "react-native";
import { Stack } from "expo-router";
import { BackArrow, BackToHome, HomeButton, stackOptions } from "@/ui/tabs";
import { colors } from "@/ui/theme";

// Profile (Summary / Asset / Documents tabs) returns to Home; inner screens keep a normal back arrow plus a Home icon.
const withHome = { headerRight: ({ tintColor }: { tintColor?: ColorValue }) => <HomeButton tintColor={tintColor} /> };

export default function ProfileStack() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen
        name="(tabs)"
        options={{ title: "Profile", headerBackVisible: false, headerLeft: () => <BackToHome />, contentStyle: { backgroundColor: colors.primary } }}
      />
      {/* Same green header, white title and ← arrow as Profile. */}
      <Stack.Screen name="edit" options={{ title: "Edit Profile", headerBackVisible: false, headerLeft: () => <BackArrow />, contentStyle: { backgroundColor: colors.primary } }} />
      <Stack.Screen name="changes" options={{ title: "My change requests", ...withHome }} />
      <Stack.Screen name="settings" options={{ title: "Settings", ...withHome }} />
      <Stack.Screen name="password" options={{ title: "Change password", ...withHome }} />
    </Stack>
  );
}
