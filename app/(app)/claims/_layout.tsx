import { Stack } from "expo-router";
import { stackOptions } from "@/ui/tabs";

export default function ClaimsStack() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="index" options={{ title: "Claims" }} />
      <Stack.Screen name="new" options={{ title: "New Claim" }} />
      <Stack.Screen name="[id]" options={{ title: "Claim" }} />
    </Stack>
  );
}
