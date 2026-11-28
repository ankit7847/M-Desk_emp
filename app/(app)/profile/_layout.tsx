import { Stack } from "expo-router";
import { stackOptions } from "@/ui/tabs";

export default function ProfileStack() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="index" options={{ title: "My Profile" }} />
      <Stack.Screen name="edit" options={{ title: "Edit Profile" }} />
      <Stack.Screen name="changes" options={{ title: "My change requests" }} />
      <Stack.Screen name="settings" options={{ title: "Settings" }} />
      <Stack.Screen name="password" options={{ title: "Change password" }} />
    </Stack>
  );
}
