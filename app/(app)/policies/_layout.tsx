import { Stack } from "expo-router";
import { stackOptions } from "@/ui/tabs";

export default function PoliciesStack() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="index" options={{ title: "Company Policies" }} />
      <Stack.Screen name="[id]" options={{ title: "Policy" }} />
      <Stack.Screen name="posh" options={{ title: "POSH" }} />
      <Stack.Screen name="complaint" options={{ title: "Confidential complaint" }} />
    </Stack>
  );
}
