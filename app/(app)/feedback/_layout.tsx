import { Stack } from "expo-router";
import { stackOptions } from "@/ui/tabs";

export default function FeedbackStack() {
  return <Stack screenOptions={stackOptions}><Stack.Screen name="index" options={{ title: "Feedback" }} /></Stack>;
}
