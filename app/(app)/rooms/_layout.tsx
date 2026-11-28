import { Stack } from "expo-router";
import { stackOptions } from "@/ui/tabs";

export default function RoomsStack() {
  return <Stack screenOptions={stackOptions}><Stack.Screen name="index" options={{ title: "Meeting Rooms" }} /></Stack>;
}
