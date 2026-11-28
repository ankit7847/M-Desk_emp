import { Stack } from "expo-router";
import { stackOptions } from "@/ui/tabs";

export default function DocumentsStack() {
  return <Stack screenOptions={stackOptions}><Stack.Screen name="index" options={{ title: "Documents" }} /></Stack>;
}
