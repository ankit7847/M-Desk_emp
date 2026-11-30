import type { ColorValue } from "react-native";
import { Stack } from "expo-router";
import { BackToHome, HomeButton, stackOptions } from "@/ui/tabs";
import { colors, fonts } from "@/ui/theme";

// The list's back arrow always returns to Home; deeper screens keep a normal back arrow plus a Home icon.
const withHome = { headerRight: ({ tintColor }: { tintColor?: ColorValue }) => <HomeButton tintColor={tintColor} /> };

export default function PoliciesStack() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen
        name="index"
        options={{
          title: "Company Policies",
          headerStyle: { backgroundColor: colors.primary },
          headerTitleStyle: { fontFamily: fonts.semibold, fontSize: 17 },
          contentStyle: { backgroundColor: colors.primary },
          headerBackVisible: false,
          headerLeft: () => <BackToHome />,
        }}
      />
      <Stack.Screen name="[id]" options={{ title: "Policy", ...withHome }} />
      <Stack.Screen name="posh" options={{ title: "POSH", ...withHome }} />
      <Stack.Screen name="complaint" options={{ title: "Confidential complaint", ...withHome }} />
    </Stack>
  );
}
