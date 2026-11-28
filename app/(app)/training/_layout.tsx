import { Stack } from "expo-router";
import { stackOptions } from "@/ui/tabs";

export default function TrainingStack() {
  return <Stack screenOptions={stackOptions}><Stack.Screen name="index" options={{ title: "Training" }} /></Stack>;
}
