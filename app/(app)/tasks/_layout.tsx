import { Stack } from "expo-router";
import { stackOptions } from "@/ui/tabs";

export default function TasksStack() {
  return <Stack screenOptions={stackOptions}><Stack.Screen name="index" options={{ title: "My Tasks" }} /></Stack>;
}
