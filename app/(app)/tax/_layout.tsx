import { Stack } from "expo-router";
import { stackOptions } from "@/ui/tabs";

export default function TaxStack() {
  return <Stack screenOptions={stackOptions}><Stack.Screen name="index" options={{ title: "Income Tax" }} /></Stack>;
}
