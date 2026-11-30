import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { ErrorBox, Loading, Screen } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";
import { ClaimPeriod, EligCard, parseClaimGroups } from "./index";

// Per-category eligibility breakdown, opened from the "Claim Details" button on the Claims screen.
export default function ClaimDetails() {
  const router = useRouter();
  const load = useCallback(() => api<any>("/api/hr/claims"), []);
  const { data, error, loading, reload } = useLoad(load);
  const groups = parseClaimGroups(data);

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />

      {/* Eligibility / Recent Claims toggle (Eligibility is the current page) */}
      <View style={{ flexDirection: "row", backgroundColor: "#EFEFE9", borderRadius: radius.md, padding: 4 }}>
        <View style={{ flex: 1, backgroundColor: colors.primary, borderRadius: radius.sm, paddingVertical: 9, alignItems: "center" }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: "#fff" }}>Eligibility</Text>
        </View>
        <Pressable onPress={() => router.replace({ pathname: "/(app)/claims", params: { tab: "recent" } } as any)} style={{ flex: 1, borderRadius: radius.sm, paddingVertical: 9, alignItems: "center" }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.muted }}>Recent Claims</Text>
        </Pressable>
      </View>

      <ClaimPeriod />

      {loading && !data ? <Loading /> : null}
      {groups.map((g, i) => <EligCard key={i} g={g} />)}
    </Screen>
  );
}
